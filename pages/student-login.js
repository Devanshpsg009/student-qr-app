import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import Link from 'next/link';

export default function StudentLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setError('Incorrect email or password.');
      setLoading(false);
      return;
    }

    router.push('/student-dashboard');
  }

  return (
    <div className="page">
      <Link href="/" className="topbar-back" style={{ alignSelf: 'flex-start', maxWidth: 420, width: '100%', marginBottom: 20 }}>← Back to home</Link>
      <div className="eyebrow">Student access</div>
      <h1>Find your pass</h1>
      <p className="subtitle">Log in with the email and password you registered with</p>

      <form className="panel" onSubmit={handleSubmit}>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <button className="btn" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        {error && <div className="error-text">{error}</div>}
      </form>
    </div>
  );
}