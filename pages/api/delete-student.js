import { supabaseAdmin } from '../../lib/supabaseAdmin';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { studentId, accessToken } = req.body;
  if (!studentId || !accessToken) return res.status(400).json({ error: 'Missing fields' });

  const callerClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${accessToken}` } } }
  );
  const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !caller) return res.status(401).json({ error: 'Not authenticated' });

  const { data: callerStaff } = await supabaseAdmin.from('staff').select('role').eq('id', caller.id).single();
  if (!callerStaff || callerStaff.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can remove students' });
  }

  const { data: student } = await supabaseAdmin.from('students').select('user_id').eq('id', studentId).single();

  await supabaseAdmin.from('students').delete().eq('id', studentId);

  if (student?.user_id) {
    await supabaseAdmin.auth.admin.deleteUser(student.user_id);
  }

  return res.status(200).json({ success: true });
}