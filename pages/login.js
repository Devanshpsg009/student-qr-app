import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import Link from 'next/link';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError('Incorrect email or password.');
      setLoading(false);
      return;
    }

    const { data: staffRow, error: staffError } = await supabase
      .from('staff')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (staffError || !staffRow) {
      setError('This account has no staff access.');
      await supabase.auth.signOut();
      setLoading(false);
      return;
    }
    const roleRoutes = { admin: '/admin', guard: '/scan', refreshment: '/refreshment' };
    router.push(roleRoutes[staffRow.role] || '/login');
  }

  return (
    <div className="page">
      <Link href="/" className="topbar-back" style={{ alignSelf: 'flex-start', maxWidth: 420, width: '100%', marginBottom: 20 }}>← Back to home</Link>
      <div className="eyebrow">Staff access</div>
      <h1>Sign in</h1>
      <p className="subtitle">For gate security and event admins only</p>

      <form className="panel" onSubmit={handleLogin}>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="btn" disabled={loading}>
          {loading ? 'Checking…' : 'Sign in'}
        </button>
        {error && <div className="error-text">{error}</div>}
      </form>
    </div>
  );
}