import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

// Escape user-provided strings before embedding into HTML emails
const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

export async function POST(request) {
  const missing = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'GMAIL_USER',
    'GMAIL_APP_PASSWORD',
    'ADMIN_EMAIL',
  ].filter((k) => !process.env[k]);

  if (missing.length) {
    return Response.json(
      { error: `Email notifications are not configured. Missing: ${missing.join(', ')}` },
      { status: 500 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    .trim()
    .replace(/\/rest\/v1\/?$/, '')
    .replace(/\/+$/, '');

  const admin = createClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
    { auth: { persistSession: false } }
  );

  let claimedId = null;

  try {
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const { inquiryId } = await request.json();

    if (!inquiryId) {
      return Response.json({ error: 'Missing inquiryId' }, { status: 400 });
    }

    // 1. Load inquiry and linked property
    const { data: inquiry, error: inquiryError } = await admin
      .from('inquiries')
      .select('*, properties(id, title, city, owner_id)')
      .eq('id', inquiryId)
      .single();

    if (inquiryError || !inquiry) {
      return Response.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    // 2. If the inquiry belongs to a signed-in sender, verify caller identity
    let callerEmail = '';
    if (token) {
      const { data: userData } = await admin.auth.getUser(token);
      callerEmail = userData?.user?.email || '';
      if (inquiry.sender_id && userData?.user?.id !== inquiry.sender_id) {
        return Response.json({ error: 'Not allowed' }, { status: 403 });
      }
    } else if (inquiry.sender_id) {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    // 3. Atomically claim this inquiry so each message sends at most one email
    const { data: claimed } = await admin
      .from('inquiries')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', inquiryId)
      .is('notified_at', null)
      .select('id');

    if (!claimed?.length) {
      return Response.json({ ok: true, skipped: 'already sent' });
    }
    claimedId = inquiryId;

    // 4. Resolve recipients: Admin + Property Owner
    const recipients = new Set([process.env.ADMIN_EMAIL]);
    if (process.env.NOTIFY_OWNER !== 'false' && inquiry.properties?.owner_id) {
      const { data: ownerData } = await admin.auth.admin.getUserById(inquiry.properties.owner_id);
      if (ownerData?.user?.email) {
        recipients.add(ownerData.user.email);
      }
    }

    // 5. Build and send email via Nodemailer (Gmail App Password)
    const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const property = inquiry.properties || {};
    const propertyLink = `${site}/properties/${property.id}`;
    const buyerName = inquiry.buyer_name || inquiry.sender_name || 'Interested Buyer';
    const buyerPhone = inquiry.buyer_phone || inquiry.sender_phone || '-';
    const buyerEmail = inquiry.buyer_email || callerEmail || '';

    const text = [
      `New HomeConnect Inquiry: ${property.title}${property.city ? ` (${property.city})` : ''}`,
      '',
      `Buyer Name: ${buyerName}`,
      `Phone: ${buyerPhone}`,
      `Email: ${buyerEmail || '-'}`,
      '',
      'Message:',
      inquiry.message,
      '',
      `View Property: ${propertyLink}`,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;color:#13232c">
        <h2 style="margin:0 0 8px;color:#0e6b73">New HomeConnect Inquiry</h2>
        <p style="margin:0 0 16px">
          Property: <a href="${esc(propertyLink)}" style="color:#0e6b73;font-weight:bold">${esc(property.title)}</a>${property.city ? `, ${esc(property.city)}` : ''}
        </p>
        <table style="border-collapse:collapse;width:100%">
          <tr><td style="padding:5px 12px 5px 0;color:#64748b;width:90px">Buyer Name</td><td style="font-weight:600">${esc(buyerName)}</td></tr>
          <tr><td style="padding:5px 12px 5px 0;color:#64748b">Phone</td><td>${esc(buyerPhone)}</td></tr>
          <tr><td style="padding:5px 12px 5px 0;color:#64748b">Email</td><td>${esc(buyerEmail || '-')}</td></tr>
        </table>
        <p style="margin:16px 0 6px;color:#64748b;font-size:13px">Message</p>
        <div style="padding:12px 14px;background:#f1f5f9;border-radius:8px;white-space:pre-wrap">${esc(inquiry.message)}</div>
        <p style="margin-top:16px;font-size:13px;color:#475569">
          <a href="${esc(propertyLink)}" style="color:#0e6b73">Open property listing</a> · Reply directly to this email to reach the buyer.
        </p>
      </div>
    `;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: `"HomeConnect" <${process.env.GMAIL_USER}>`,
      to: Array.from(recipients).join(','),
      ...(buyerEmail ? { replyTo: buyerEmail } : {}),
      subject: `New HomeConnect Inquiry: ${property.title}`,
      text,
      html,
    });

    return Response.json({ ok: true });
  } catch (err) {
    if (claimedId) {
      await admin.from('inquiries').update({ notified_at: null }).eq('id', claimedId);
    }
    console.error('notify-inquiry failed:', err);
    return Response.json({ error: 'Could not send email notification' }, { status: 500 });
  }
}
