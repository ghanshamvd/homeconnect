import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

// Escape user text before putting it in an HTML email
const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function POST(request) {
  const missing = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'ADMIN_EMAIL']
    .filter((k) => !process.env[k]);
  if (missing.length) {
    return Response.json({ error: `Email is not set up. Missing: ${missing.join(', ')}` }, { status: 500 });
  }

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  let claimedId = null;
  try {
    const token = (request.headers.get('authorization') || '').replace('Bearer ', '');
    const { inquiryId } = await request.json();
    if (!token || !inquiryId) return Response.json({ error: 'Bad request' }, { status: 400 });

    // 1. Who is calling? (verified by Supabase, cannot be faked)
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData?.user) return Response.json({ error: 'Not logged in' }, { status: 401 });
    const buyer = userData.user;

    // 2. Load the message and its property
    const { data: inquiry } = await admin
      .from('inquiries')
      .select('*, properties(id, title, city, owner_id)')
      .eq('id', inquiryId)
      .single();
    if (!inquiry || inquiry.sender_id !== buyer.id) {
      return Response.json({ error: 'Not allowed' }, { status: 403 });
    }

    // 3. Make sure each message is emailed only once
    const { data: claimed } = await admin
      .from('inquiries')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', inquiryId)
      .is('notified_at', null)
      .select('id');
    if (!claimed?.length) return Response.json({ ok: true, skipped: 'already sent' });
    claimedId = inquiryId;

    // 4. Work out who gets the email
    const recipients = new Set([process.env.ADMIN_EMAIL]);
    if (process.env.NOTIFY_OWNER !== 'false' && inquiry.properties?.owner_id) {
      const { data: ownerData } = await admin.auth.admin.getUserById(inquiry.properties.owner_id);
      if (ownerData?.user?.email) recipients.add(ownerData.user.email);
    }

    // 5. Send it
    const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const property = inquiry.properties || {};
    const link = `${site}/properties/${property.id}`;
    const siteName = process.env.SITE_NAME || 'Property enquiries';

    const text = [
      `New enquiry about: ${property.title}${property.city ? ' (' + property.city + ')' : ''}`,
      '',
      `Name: ${inquiry.sender_name || '-'}`,
      `Phone: ${inquiry.sender_phone || '-'}`,
      `Email: ${buyer.email}`,
      '',
      'Message:',
      inquiry.message,
      '',
      `View the property: ${link}`,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px">
        <h2 style="margin:0 0 8px">New enquiry</h2>
        <p style="margin:0 0 16px">About <a href="${esc(link)}">${esc(property.title)}</a>${property.city ? ', ' + esc(property.city) : ''}</p>
        <table style="border-collapse:collapse">
          <tr><td style="padding:4px 12px 4px 0;color:#666">Name</td><td>${esc(inquiry.sender_name || '-')}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Phone</td><td>${esc(inquiry.sender_phone || '-')}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#666">Email</td><td>${esc(buyer.email)}</td></tr>
        </table>
        <p style="margin:16px 0 4px;color:#666">Message</p>
        <div style="padding:12px;background:#f3f6f7;border-radius:6px;white-space:pre-wrap">${esc(inquiry.message)}</div>
        <p style="margin-top:16px"><a href="${esc(link)}">Open the property</a>. You can reply to this email to answer the buyer directly.</p>
      </div>`;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
    });

    await transporter.sendMail({
      from: `"${siteName}" <${process.env.GMAIL_USER}>`,
      to: Array.from(recipients).join(','),
      replyTo: buyer.email,
      subject: `New enquiry: ${property.title}`,
      text,
      html,
    });

    return Response.json({ ok: true });
  } catch (err) {
    // If the email failed, allow a retry later
    if (claimedId) await admin.from('inquiries').update({ notified_at: null }).eq('id', claimedId);
    console.error('notify-inquiry failed:', err);
    return Response.json({ error: 'Could not send email' }, { status: 500 });
  }
}
