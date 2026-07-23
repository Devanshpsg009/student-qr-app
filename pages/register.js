import { useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabaseClient';

export default function Register() {
  const [form, setForm] = useState({ name: '', class: '', roll_no: '', email: '' });
  const [qrDataUrl, setQrDataUrl] = useState(null);
  const [status, setStatus] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('Saving...');

    const { data, error } = await supabase
      .from('students')
      .insert([form])
      .select()
      .single();

    if (error) {
      setStatus('Something went wrong: ' + error.message);
      return;
    }

    // Encode ONLY the student's unique id in the QR — not their personal details.
    const qr = await QRCode.toDataURL(data.id);
    setQrDataUrl(qr);
    setStatus('Registered. Save this QR code — it is your entry pass.');
  };

  return (
    <div style={{ maxWidth: 420, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>Student registration</h2>

      {!qrDataUrl && (
        <form onSubmit={handleSubmit}>
          <input name="name" placeholder="Full name" onChange={handleChange} required
            style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
          <input name="class" placeholder="Class / Grade" onChange={handleChange}
            style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
          <input name="roll_no" placeholder="Roll number" onChange={handleChange}
            style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
          <input name="email" type="email" placeholder="Email" onChange={handleChange}
            style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
          <button type="submit" style={{ padding: '8px 16px' }}>Register</button>
        </form>
      )}

      {qrDataUrl && (
        <div style={{ textAlign: 'center' }}>
          <img src={qrDataUrl} alt="Your entry QR code" style={{ width: 240, height: 240 }} />
          <p>Screenshot or download this — show it at the entry gate.</p>
          <a href={qrDataUrl} download="entry-pass.png">Download QR</a>
        </div>
      )}

      <p>{status}</p>
    </div>
  );
}
