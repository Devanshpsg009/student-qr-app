import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useRequireRole } from '../lib/useAuth';
import TopBar from '../components/TopBar';

export default function Refreshment() {
  const { staffUser, loading } = useRequireRole('refreshment');
  const scannerRef = useRef(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState('Point the camera at a student QR code');
  const busyRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    let html5QrCode;

    import('html5-qrcode').then(({ Html5Qrcode }) => {
      html5QrCode = new Html5Qrcode('reader');
      html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        onScanSuccess,
        () => {}
      );
      scannerRef.current = html5QrCode;
    });

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [loading]);

  const onScanSuccess = async (studentId) => {
    if (busyRef.current) return;
    busyRef.current = true;

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error || !student) {
      setResult(null);
      setStatus('fail');
      setMessage('Not found — this QR does not match any registered student');
    } else if (!student.checked_in) {
      setResult(student);
      setStatus('fail');
      setMessage('Not checked in at the gate — entry not verified, refreshment denied');
    } else if (student.refreshment_claimed) {
      setResult(student);
      setStatus('fail');
      setMessage('Already claimed refreshment — one per student');
    } else {
      await supabase
        .from('students')
        .update({ refreshment_claimed: true, refreshment_claimed_at: new Date().toISOString() })
        .eq('id', studentId);
      setResult(student);
      setStatus('ok');
      setMessage('Eligible — hand out refreshment');
    }

    setTimeout(() => { busyRef.current = false; }, 2000);
  };

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  if (loading) {
    return <div className="page"><p className="subtitle">Checking credentials…</p></div>;
  }

  return (
    <div className="page">
      <TopBar backHref="/" backLabel="Home" roleName="Refreshment" onSignOut={handleSignOut} />

      <div className="eyebrow">Refreshment counter</div>
      <h1>Coupon check</h1>
      <p className="subtitle">Signed in as {staffUser.name}</p>

      <div className="panel">
        <div id="reader" style={{ width: '100%', borderRadius: 6, overflow: 'hidden' }}></div>

        {status ? (
          <div className={`flip-tile ${status}`} style={{ marginTop: 16 }}>
            <div className={`status-word ${status}`}>{status === 'ok' ? 'ELIGIBLE' : 'DENIED'}</div>
            <p style={{ margin: '8px 0 0 0', color: 'var(--text-dim)', fontSize: 13 }}>{message}</p>
            {result && (
              <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}>
                {result.photo_url ? (
                  <img src={result.photo_url} alt={result.name} style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                ) : (
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--bg)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: 'var(--text-dim)' }}>No photo</div>
                )}
                <div style={{ fontFamily: 'var(--mono)', fontSize: 14 }}>
                  <div>{result.name}</div>
                  <div style={{ color: 'var(--text-dim)' }}>{result.course} · Roll {result.roll_no}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="subtitle" style={{ marginTop: 16, marginBottom: 0 }}>{message}</p>
        )}
      </div>
    </div>
  );
}