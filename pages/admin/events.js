import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';
import { useRequireRole } from '../../lib/useAuth';
import TopBar from '../../components/TopBar';

export default function EventsAdmin() {
  const { staffUser, loading } = useRequireRole('admin');
  const router = useRouter();
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ name: '', event_date: '', venue: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', event_date: '', venue: '' });

  function startEdit(ev) {
    setEditingId(ev.id);
    setEditForm({
      name: ev.name,
      event_date: ev.event_date ? new Date(ev.event_date).toISOString().slice(0, 16) : '',
      venue: ev.venue || '',
    });
  }

  async function handleSaveEdit(id) {
    await supabase.from('events').update({
      name: editForm.name,
      event_date: editForm.event_date || null,
      venue: editForm.venue,
    }).eq('id', id);
    setEditingId(null);
    fetchEvents();
  }

  useEffect(() => { if (!loading) fetchEvents(); }, [loading]);

  async function fetchEvents() {
    const { data } = await supabase.from('events').select('*').order('created_at', { ascending: false });
    setEvents(data || []);
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const { error: insertError } = await supabase.from('events').insert([{
      name: form.name,
      event_date: form.event_date || null,
      venue: form.venue,
      is_active: false,
    }]);

    if (insertError) {
      setError(insertError.message);
    } else {
      setForm({ name: '', event_date: '', venue: '' });
      fetchEvents();
    }
    setSubmitting(false);
  }

  async function handleSetActive(id) {
    await supabase.from('events').update({ is_active: false }).neq('id', id);
    await supabase.from('events').update({ is_active: true }).eq('id', id);
    fetchEvents();
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete "${name}"? This permanently removes all students registered for this event. Staff accounts are not affected.`)) return;
    await supabase.from('events').delete().eq('id', id);
    fetchEvents();
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (loading) return <div className="page"><p className="subtitle">Checking credentials…</p></div>;

  return (
    <div className="page">
      <TopBar backHref="/admin" backLabel="Roster" roleName="Admin" onSignOut={handleSignOut} />

      <div className="eyebrow">Event management</div>
      <h1>Events</h1>
      <p className="subtitle">Only the active event accepts new student registrations</p>

      <form className="panel" onSubmit={handleCreate} style={{ marginBottom: 24 }}>
        <div className="eyebrow">Create event</div>
        <div className="field"><label>Event name</label><input name="name" value={form.name} onChange={handleChange} required /></div>
        <div className="field"><label>Date</label><input name="event_date" type="datetime-local" value={form.event_date} onChange={handleChange} /></div>
        <div className="field"><label>Venue</label><input name="venue" value={form.venue} onChange={handleChange} /></div>
        <button className="btn" disabled={submitting}>{submitting ? 'Creating…' : 'Create event'}</button>
        {error && <div className="error-text">{error}</div>}
      </form>

      <table className="board">
        <thead><tr><th>Name</th><th>Date</th><th>Venue</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {events.map((ev) => (
            <tr key={ev.id}>
              {editingId === ev.id ? (
                <>
                  <td><input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--panel-border)', borderRadius: 4, padding: 4, color: 'var(--text)' }} /></td>
                  <td><input type="datetime-local" value={editForm.event_date} onChange={(e) => setEditForm({ ...editForm, event_date: e.target.value })} style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--panel-border)', borderRadius: 4, padding: 4, color: 'var(--text)' }} /></td>
                  <td><input value={editForm.venue} onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })} style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--panel-border)', borderRadius: 4, padding: 4, color: 'var(--text)' }} /></td>
                  <td colSpan={2} style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => handleSaveEdit(ev.id)} className="btn btn-sm" style={{ width: 'auto' }}>Save</button>
                    <button onClick={() => setEditingId(null)} className="btn btn-secondary btn-sm">Cancel</button>
                  </td>
                </>
              ) : (
                <>
                  <td>{ev.name}</td>
                  <td>{ev.event_date ? new Date(ev.event_date).toLocaleString() : '—'}</td>
                  <td>{ev.venue || '—'}</td>
                  <td><span className={`pill ${ev.is_active ? 'in' : 'pending'}`}>{ev.is_active ? 'Active' : 'Closed'}</span></td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => startEdit(ev)} className="btn btn-secondary btn-sm">Edit</button>
                    {!ev.is_active && (
                      <button onClick={() => handleSetActive(ev.id)} className="btn btn-secondary btn-sm">Set active</button>
                    )}
                    <button onClick={() => handleDelete(ev.id, ev.name)} className="btn btn-sm" style={{ background: 'var(--red)', width: 'auto' }}>Delete</button>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}