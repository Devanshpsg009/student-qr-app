import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../../lib/supabaseClient';
import { useRequireRole } from '../../../lib/useAuth';
import TopBar from '../../../components/TopBar';

export default function StudentDetail() {
  const { staffUser, loading } = useRequireRole('admin');
  const router = useRouter();
  const { id } = router.query;
  const [student, setStudent] = useState(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => { if (!loading && id) fetchStudent(); }, [loading, id]);

  async function fetchStudent() {
    setFetching(true);
    const { data } = await supabase.from('students').select('*').eq('id', id).single();
    setStudent(data);
    setFetching(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  async function handleDelete() {
    if (!confirm(`Remove ${student.name} from the roster? This can't be undone.`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch('/api/delete-student', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: id, accessToken: session.access_token }),
    });
    router.push('/admin');
  }

  if (loading || fetching) return <div className="page"><p className="subtitle">Loading…</p></div>;
  if (!student) return <div className="page"><p className="subtitle">Student not found.</p></div>;

  return (
    <div className="page">
      <TopBar backHref="/admin" backLabel="Roster" roleName="Admin" onSignOut={handleSignOut} />

      <div className="panel" style={{ textAlign: 'center', marginBottom: 20 }}>
        {student.photo_url ? (
          <img src={student.photo_url} alt={student.name} style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 16px' }} />
        ) : (
          <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'var(--bg)', margin: '0 auto 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: 12 }}>
            No photo
          </div>
        )}
        <h1 style={{ margin: 0 }}>{student.name}</h1>
        <p className="subtitle" style={{ marginBottom: 16 }}>Course {student.course || student.class} · Roll {student.roll_no}</p>
        <span className={`pill ${student.checked_in ? 'in' : 'pending'}`}>{student.checked_in ? 'Checked in' : 'Not checked in'}</span>
        {' '}
        <span className={`pill ${student.refreshment_claimed ? 'in' : 'pending'}`}>{student.refreshment_claimed ? 'Refreshment claimed' : 'Refreshment pending'}</span>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="eyebrow">Details</div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 14, lineHeight: 2 }}>
          <div>Email: {student.email}</div>
          <div>Registered: {new Date(student.created_at || Date.now()).toLocaleString()}</div>
          <div>Checked in at: {student.checked_in_at ? new Date(student.checked_in_at).toLocaleString() : '—'}</div>
        </div>
      </div>

      <button onClick={handleDelete} className="btn" style={{ background: 'var(--red)', maxWidth: 420 }}>Remove student</button>
    </div>
  );
}