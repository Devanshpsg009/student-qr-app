import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import { useRequireRole } from '../lib/useAuth';
import TopBar from '../components/TopBar';

export default function Admin() {
  const { staffUser, loading } = useRequireRole('admin');
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [fetching, setFetching] = useState(true);

  useEffect(() => { if (!loading) fetchStudents(); }, [loading]);

  async function fetchStudents() {
    setFetching(true);
    const { data } = await supabase
      .from('students')
      .select('*')
      .order('checked_in_at', { ascending: false, nullsFirst: false });
    setStudents(data || []);
    setFetching(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (loading) return <div className="page"><p className="subtitle">Checking credentials…</p></div>;

  const total = students.length;
  const checkedIn = students.filter((s) => s.checked_in).length;

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return s.name?.toLowerCase().includes(q) || String(s.roll_no).includes(q) || (s.course || s.class)?.toLowerCase?.().includes(q) || s.email?.toLowerCase().includes(q);
  });

  return (
    <div className="page">
      <TopBar backHref="/" backLabel="Home" roleName="Admin" onSignOut={handleSignOut} />

      <div className="eyebrow">Control tower</div>
      <h1>Admin dashboard</h1>
      <p className="subtitle">Signed in as {staffUser.name}</p>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, width: '100%', maxWidth: 1000 }}>
        <Link href="/admin/staff" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Manage staff</Link>
        <Link href="/admin/events" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Manage events</Link>
        <Link href="/admin/import" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>Bulk import</Link>
      </div>

      <div className="stat-row">
        <div className="stat-card"><div className="num">{total}</div><div className="label">Registered</div></div>
        <div className="stat-card"><div className="num">{checkedIn}</div><div className="label">Checked in</div></div>
        <div className="stat-card"><div className="num">{total - checkedIn}</div><div className="label">Pending</div></div>
      </div>

      <div style={{ width: '100%', maxWidth: 1000, display: 'flex', gap: 12, marginBottom: 16 }}>
        <input
          placeholder="Search by name, roll no, course, email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, background: 'var(--panel)', border: '1px solid var(--panel-border)', borderRadius: 6, padding: '11px 12px', color: 'var(--text)', fontSize: 14 }}
        />
        <button onClick={fetchStudents} className="btn btn-secondary" style={{ width: 120 }}>{fetching ? 'Loading…' : 'Refresh'}</button>
      </div>

      <table className="board">
        <thead>
          <tr><th>Name</th><th>Course</th><th>Roll no</th><th>Entry</th><th>Refreshment</th><th>Checked in at</th></tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.id} onClick={() => router.push(`/admin/student/${s.id}`)} style={{ cursor: 'pointer' }}>
              <td>{s.name}</td>
              <td>{s.course}</td>
              <td>{s.roll_no}</td>
              <td><span className={`pill ${s.checked_in ? 'in' : 'pending'}`}>{s.checked_in ? 'Checked in' : 'Pending'}</span></td>
              <td><span className={`pill ${s.refreshment_claimed ? 'in' : 'pending'}`}>{s.refreshment_claimed ? 'Claimed' : 'Pending'}</span></td>
              <td>{s.checked_in_at ? new Date(s.checked_in_at).toLocaleString() : '—'}</td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No matching students</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}