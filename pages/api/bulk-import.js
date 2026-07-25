import { supabaseAdmin } from '../../lib/supabaseAdmin';
import { transporter } from '../../lib/mailer';
import { createClient } from '@supabase/supabase-js';

function randomPassword() {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit numeric
}
export const config = {
  maxDuration: 120,
};
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { rows, accessToken, siteUrl } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided' });
  }

  // Verify caller is a real admin
  const callerClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
  );
  const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !caller) return res.status(401).json({ error: 'Not authenticated' });

  const { data: callerStaff } = await supabaseAdmin.from('staff').select('role').eq('id', caller.id).single();
  if (!callerStaff || callerStaff.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can import students' });
  }

  const { data: activeEvent } = await supabaseAdmin.from('events').select('id').eq('is_active', true).single();
  if (!activeEvent) return res.status(400).json({ error: 'No active event — create and activate one first' });

  const results = [];

  for (const row of rows) {
    const { name, course, roll_no, email } = row;
    if (!name || !email) {
      results.push({ email, status: 'skipped', reason: 'missing name or email' });
      continue;
    }

    const password = randomPassword();

    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createError) {
      results.push({ email, status: 'failed', reason: createError.message });
      continue;
    }

    const { error: insertError } = await supabaseAdmin.from('students').insert([{
      name,
      course,
      roll_no,
      email,
      user_id: newUser.user.id,
      event_id: activeEvent.id,
    }]);

    if (insertError) {
      results.push({ email, status: 'failed', reason: insertError.message });
      continue;
    }

    try {
      await transporter.sendMail({
        from: `"Event Entry" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Your event entry login',
        html: `
          <p>Hi ${name},</p>
          <p>Your account for event entry has been created. Use these details to log in and view your QR pass:</p>
          <p><b>Login page:</b> ${siteUrl}/student-login<br/>
          <b>Email:</b> ${email}<br/>
          <b>Password:</b> ${password}</p>
          <p>Please log in before the event and upload a profile photo — it's required for entry.</p>
        `,
      });
      results.push({ email, status: 'success' });
    } catch (emailError) {
      results.push({ email, status: 'created_but_email_failed', reason: emailError.message });
    }
  }

  return res.status(200).json({ results });
}
