import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';
import { useRequireRole } from '../../lib/useAuth';
import TopBar from '../../components/TopBar';

export default function StaffAdmin() {
  const { staffUser, loading } = useRequireRole('admin');
  const router = useRouter();
  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'guard' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(true);

  useEffect(() => { if (!loading) fetchStaff(); }, [loading]);

  async function fetchStaff() {
    setFetching(true);
    const { data } = await supabase.from('staff').select('*').order('role');
    setStaffList(data || []);
    setFetching(false);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const { data: { session } } = await supabase.auth.getSession();

    const res = await fetch('/api/create-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, accessToken: session.access_token }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(result.error || 'Failed to create staff account');
      setSubmitting(false);
      return;
    }

    setForm({ name: '', email: '', password: '', role: 'guard' });
    setSubmitting(false);
    fetchStaff();
  }

  async function handleRemove(id, name) {
    if (!confirm(`Remove ${name}'s staff access? Their login will stop working for staff pages.`)) return;
    await supabase.from('staff').delete().eq('id', id);
    fetchStaff();
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (loading) return <div className="page"><p className="subtitle">Checking credentials…</p></div>;

  return (
    <div className="page">
      <TopBar backHref="/admin" backLabel="Roster" roleName="Admin" onSignOut={handleSignOut} />

      <div className="eyebrow">Staff management</div>
      <h1>Guards & admins</h1>
      <p className="subtitle">Signed in as {staffUser.name}</p>

      <form className="panel" onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
        <div className="eyebrow">Add staff member</div>
        <div className="field"><label>Name</label><input name="name" value={form.name} onChange={handleChange} required /></div>
        <div className="field"><label>Email</label><input name="email" type="email" value={form.email} onChange={handleChange} required /></div>
        <div className="field"><label>Password</label><input name="password" type="password" minLength={6} value={form.password} onChange={handleChange} required /></div>
        <div className="field">
          <label>Role</label>
          <select name="role" value={form.role} onChange={handleChange}>
            <option value="guard">Guard</option>
            <option value="refreshment">Refreshment</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button className="btn" disabled={submitting}>{submitting ? 'Creating…' : 'Create account'}</button>
        {error && <div className="error-text">{error}</div>}
      </form>

      <table className="board">
        <thead><tr><th>Name</th><th>Role</th><th></th></tr></thead>
        <tbody>
          {staffList.map((s) => (
            <tr key={s.id}>
              <td>{s.name}{s.id === staffUser.id ? ' (you)' : ''}</td>
              <td><span className="pill in">{s.role}</span></td>
              <td>
                {s.id !== staffUser.id && (
                  <button onClick={() => handleRemove(s.id, s.name)} className="btn btn-secondary btn-sm">Remove</button>
                )}
              </td>
            </tr>
          ))}
          {!fetching && staffList.length === 0 && (
            <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 20 }}>No staff yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}