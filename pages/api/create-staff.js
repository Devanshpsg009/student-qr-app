import { supabaseAdmin } from '../../lib/supabaseAdmin';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { email, password, name, role, accessToken } = req.body;

  if (!email || !password || !name || !role || !accessToken) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  if (!['admin', 'guard', 'refreshment'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  // Verify the requester is a real, logged-in admin before doing anything
  const callerClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
  );

  const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !caller) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { data: callerStaff } = await supabaseAdmin
    .from('staff')
    .select('role')
    .eq('id', caller.id)
    .single();

  if (!callerStaff || callerStaff.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can add staff' });
  }

  // Create the login
  const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createError) {
    return res.status(400).json({ error: createError.message });
  }

  // Assign their role
  const { error: staffError } = await supabaseAdmin
    .from('staff')
    .insert([{ id: newUser.user.id, name, role }]);

  if (staffError) {
    return res.status(400).json({ error: staffError.message });
  }

  return res.status(200).json({ success: true });
}