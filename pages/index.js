import Link from 'next/link';

export default function Home() {
  return (
    <div className="page">
      <div className="eyebrow">Event entry system</div>
      <h1>Welcome</h1>
      <p className="subtitle">Register to receive your entry pass</p>

      <div className="panel" style={{ textAlign: 'center' }}>
        <Link href="/register" className="btn" style={{ display: 'block', textDecoration: 'none', marginBottom: 12 }}>
          Register for entry
        </Link>
        <Link href="/student-login" style={{ fontSize: 13, color: 'var(--text-dim)', display: 'block', marginBottom: 12 }}>
          Already registered? Find your pass
        </Link>
        <Link href="/login" style={{ fontSize: 13, color: 'var(--text-dim)' }}>
          Staff sign in
        </Link>
      </div>
    </div>
  );
}