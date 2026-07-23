import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';

export default function Register() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', class: '', roll_no: '', email: '', password: '' });
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus('');

    const { data: activeEvent } = await supabase
      .from('events')
      .select('id')
      .eq('is_active', true)
      .single();

    if (!activeEvent) {
      setStatus('No active event right now — registration is closed.');
      setSubmitting(false);
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    });

    if (authError) {
      setStatus(authError.message);
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from('students').insert([{
      name: form.name,
      class: form.class,
      roll_no: form.roll_no,
      email: form.email,
      user_id: authData.user.id,
      event_id: activeEvent.id,
    }]);

    if (insertError) {
      setStatus(insertError.message);
      setSubmitting(false);
      return;
    }

    router.push('/student-dashboard');
  };

  return (
    <div className="page">
      <div className="eyebrow">Event entry</div>
      <h1>Student registration</h1>
      <p className="subtitle">Set a password — you'll use it to log back in and find your pass</p>

      <form className="panel" onSubmit={handleSubmit}>
        <div className="field"><label>Full name</label><input name="name" onChange={handleChange} required /></div>
        <div className="field"><label>Class / grade</label><input name="class" onChange={handleChange} /></div>
        <div className="field"><label>Roll number</label><input name="roll_no" onChange={handleChange} /></div>
        <div className="field"><label>Email</label><input name="email" type="email" onChange={handleChange} required /></div>
        <div className="field"><label>Password</label><input name="password" type="password" minLength={6} onChange={handleChange} required /></div>
        <button className="btn" disabled={submitting}>{submitting ? 'Registering…' : 'Register'}</button>
        {status && <div className="error-text">{status}</div>}
      </form>
    </div>
  );
}