import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabaseClient';
import TopBar from '../components/TopBar';

export default function StudentDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [event, setEvent] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace('/student-login');
      return;
    }

    const { data: row, error: rowError } = await supabase
      .from('students')
      .select('*, events(name, event_date, venue)')
      .eq('user_id', session.user.id)
      .single();

    if (rowError || !row) {
      setError('No registration found. Please register first.');
      setLoading(false);
      return;
    }

    setStudent(row);
    setEvent(row.events);

    const qr = await QRCode.toDataURL(row.id, {
      color: { dark: '#14161a', light: '#f2b705' },
      margin: 1,
      width: 220,
    });
    setQrDataUrl(qr);
    setLoading(false);
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files[0];
    if (!file || !student) return;

    const maxSizeKB = 200;
    if (file.size > maxSizeKB * 1024) {
      setError(`File too large (${Math.round(file.size / 1024)}KB) — please upload a photo under ${maxSizeKB}KB.`);
      e.target.value = ''; // reset the file input so they can try again
      return;
    }
    setError('');
    setUploading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const path = `${session.user.id}/photo.jpg`;

    const { error: uploadError } = await supabase.storage
      .from('student-photos')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) {
      setError('Upload failed: ' + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from('student-photos').getPublicUrl(path);
    const { data: updated } = await supabase
      .from('students')
      .update({ photo_url: urlData.publicUrl })
      .eq('id', student.id)
      .select()
      .single();

    setStudent({ ...updated, events: event });
    setUploading(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) return <div className="page"><p className="subtitle">Loading your pass…</p></div>;
  if (error && !student) return <div className="page"><div className="panel" style={{ textAlign: 'center' }}><div className="error-text">{error}</div></div></div>;

  return (
    <div className="page">
      <TopBar backHref="/" backLabel="Home" roleName="Student" onSignOut={handleSignOut} />

      <div className="eyebrow">Your dashboard</div>
      <h1>{student.name}</h1>
      <p className="subtitle">Course {student.course || student.class} · Roll {student.roll_no}</p>

      <div className="panel" style={{ textAlign: 'center', marginBottom: 20 }}>
        <div className="eyebrow">Entry pass</div>
        <img src={qrDataUrl} alt="Your entry QR code" style={{ width: 200, height: 200, borderRadius: 8, margin: '8px 0 12px' }} />
        <span className={`pill ${student.checked_in ? 'in' : 'pending'}`}>
          {student.checked_in ? 'Checked in' : 'Not checked in yet'}
        </span>
        {!student.photo_url && (
          <div className="error-text" style={{ marginTop: 12 }}>
            ⚠ Profile photo required — you will be denied entry at the gate without one. Scroll down to upload.
          </div>
        )}
        <a href={qrDataUrl} download="entry-pass.png" className="btn" style={{ display: 'block', textDecoration: 'none', marginTop: 16 }}>
          Download pass
        </a>
      </div>
      <div className="panel" style={{ textAlign: 'center', marginBottom: 20 }}>
        <div className="eyebrow">Refreshment</div>
        <span className={`pill ${student.refreshment_claimed ? 'in' : 'pending'}`}>
          {student.refreshment_claimed ? 'Claimed' : 'Not claimed yet'}
        </span>
      </div>
      {event && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <div className="eyebrow">Event details</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 15 }}>{event.name}</div>
          <div style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            {event.event_date ? new Date(event.event_date).toLocaleString() : 'Date TBA'}
          </div>
          <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>{event.venue}</div>
        </div>
      )}

      <div className="panel" style={{ textAlign: 'center', border: !student.photo_url ? '1px solid var(--red)' : undefined }}>
        <div className="eyebrow">Profile photo {!student.photo_url && <span style={{ color: 'var(--red)' }}>· Required</span>}</div>
        {student.photo_url && (
          <img src={student.photo_url} alt="Your profile" style={{ width: 100, height: 100, borderRadius: '50%', objectFit: 'cover', margin: '8px 0 12px' }} />
        )}
        <p className="subtitle" style={{ fontSize: 12, marginBottom: 8 }}>Max size: 200KB (most passport-style phone photos qualify — screenshot or use a basic camera app photo, not full resolution)</p>
        <input type="file" accept="image/*" onChange={handlePhotoUpload} disabled={uploading} />
        {uploading && <p className="subtitle" style={{ marginTop: 8 }}>Uploading…</p>}
      </div>
    </div>
  );
}