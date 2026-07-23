import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Scan() {
  const scannerRef = useRef(null);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('Point the camera at a student QR code');
  const busyRef = useRef(false);

  useEffect(() => {
    let html5QrCode;

    import('html5-qrcode').then(({ Html5Qrcode }) => {
      html5QrCode = new Html5Qrcode('reader');
      html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        onScanSuccess,
        () => {} // ignore per-frame decode errors
      );
      scannerRef.current = html5QrCode;
    });

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const onScanSuccess = async (studentId) => {
    if (busyRef.current) return; // avoid re-triggering while we process the last scan
    busyRef.current = true;

    const { data: student, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error || !student) {
      setResult(null);
      setMessage('Not found — this QR does not match any registered student');
    } else if (student.checked_in) {
      setResult(student);
      setMessage('Already checked in — possible duplicate entry attempt');
    } else {
      await supabase
        .from('students')
        .update({ checked_in: true, checked_in_at: new Date().toISOString() })
        .eq('id', studentId);
      setResult(student);
      setMessage('Verified — entry allowed');
    }

    setTimeout(() => { busyRef.current = false; }, 2000); // brief cooldown before next scan
  };

  return (
    <div style={{ maxWidth: 420, margin: '40px auto', fontFamily: 'sans-serif', textAlign: 'center' }}>
      <h2>Entry scanner</h2>
      <div id="reader" style={{ width: '100%' }}></div>
      <p style={{ fontWeight: 'bold' }}>{message}</p>

      {result && (
        <div style={{ border: '1px solid #ccc', padding: 12, borderRadius: 8, marginTop: 12 }}>
          <p><strong>{result.name}</strong></p>
          <p>Class: {result.class}</p>
          <p>Roll no: {result.roll_no}</p>
        </div>
      )}
    </div>
  );
}
