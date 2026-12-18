import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function POST(request) {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceKey) {
    return Response.json(
      { error: 'Server Supabase configuration is missing.' },
      { status: 500 }
    );
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  try {
    const body = await request.json();
    const { propertyId, buyerName, buyerPhone, buyerEmail, message } = body || {};

    if (!propertyId || !buyerName?.trim() || !buyerEmail?.trim() || !message?.trim()) {
      return Response.json(
        { error: 'Property, name, email, and message are required.' },
        { status: 400 }
      );
    }

    // Ensure target property exists and is approved
    const { data: property, error: propError } = await admin
      .from('properties')
      .select('id, status')
      .eq('id', propertyId)
      .maybeSingle();

    if (propError || !property) {
      return Response.json({ error: 'Property not found.' }, { status: 404 });
    }
    if (property.status !== 'approved') {
      return Response.json(
        { error: 'Inquiries are only allowed on approved properties.' },
        { status: 403 }
      );
    }

    // Attach verified sender_id if caller is signed in and has a profile row
    let senderId = null;
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const { data: userData } = await admin.auth.getUser(token);
      if (userData?.user?.id) {
        const { data: profileRow } = await admin
          .from('profiles')
          .select('id')
          .eq('id', userData.user.id)
          .maybeSingle();
        if (profileRow) {
          senderId = profileRow.id;
        }
      }
    }

    const { data: inquiry, error: insertError } = await admin
      .from('inquiries')
      .insert({
        property_id: property.id,
        sender_id: senderId,
        buyer_name: buyerName.trim(),
        buyer_phone: buyerPhone?.trim() || null,
        buyer_email: buyerEmail.trim(),
        message: message.trim(),
      })
      .select('id')
      .single();

    if (insertError) {
      return Response.json({ error: insertError.message }, { status: 400 });
    }

    return Response.json({ id: inquiry.id });
  } catch (err) {
    console.error('create inquiry failed:', err);
    return Response.json({ error: 'Could not save inquiry.' }, { status: 500 });
  }
}
