import { useState } from 'react';
import { useRouter } from 'next/router';
import Papa from 'papaparse';
import { supabase } from '../../lib/supabaseClient';
import { useRequireRole } from '../../lib/useAuth';
import TopBar from '../../components/TopBar';

export default function Import() {
  const { staffUser, loading } = useRequireRole('admin');
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    setResults(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        // Expects CSV columns named: name, course, roll_no, email (case-insensitive, trimmed)
        const normalized = parsed.data.map((r) => {
          const lower = {};
          Object.keys(r).forEach((k) => { lower[k.trim().toLowerCase()] = r[k]?.trim(); });
          return {
            name: lower.name,
            course: lower.course || lower.class,
            roll_no: lower.roll_no || lower['roll no'] || lower.roll,
            email: lower.email,
          };
        }).filter((r) => r.name && r.email);
        setRows(normalized);
      },
    });
  }

  async function handleImport() {
    if (rows.length === 0) return;
    setSubmitting(true);
    setError('');

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const res = await fetch('/api/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows, accessToken: session.access_token, siteUrl: window.location.origin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Import failed');
      } else {
        setResults(data.results);
      }
    } catch (err) {
      setError('Request failed: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (loading) return <div className="page"><p className="subtitle">Checking credentials…</p></div>;

  return (
    <div className="page">
      <TopBar backHref="/admin" backLabel="Roster" roleName="Admin" onSignOut={handleSignOut} />

      <div className="eyebrow">Bulk import</div>
      <h1>Import from Google Form</h1>
      <p className="subtitle">Upload the CSV export — creates a login for each row and emails their password</p>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="field">
          <label>CSV file</label>
          <input type="file" accept=".csv" onChange={handleFile} />
        </div>
        <p className="subtitle" style={{ marginBottom: 12, fontSize: 12 }}>
          Expected columns: name, course, roll_no, email (column order doesn't matter)
        </p>
        {rows.length > 0 && (
          <p style={{ fontFamily: 'var(--mono)', fontSize: 13, marginBottom: 12 }}>
            Parsed {rows.length} students from {fileName}
          </p>
        )}
        <button className="btn" onClick={handleImport} disabled={rows.length === 0 || submitting}>
          {submitting ? 'Importing…' : `Create accounts + send emails (${rows.length})`}
        </button>
        {error && <div className="error-text">{error}</div>}
      </div>

      {results && (
        <table className="board">
          <thead><tr><th>Email</th><th>Status</th><th>Reason</th></tr></thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td>{r.email}</td>
                <td><span className={`pill ${r.status === 'success' ? 'in' : 'pending'}`}>{r.status}</span></td>
                <td style={{ color: 'var(--text-dim)', fontSize: 12 }}>{r.reason || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}