import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';

const API = import.meta.env.DEV ? 'http://localhost:5000' : '';
const input = { width: '100%', padding: 8, marginBottom: 12, boxSizing: 'border-box' };
const btn = (bg) => ({ width: '100%', padding: 10, background: bg, color: '#fff', border: 'none', borderRadius: 4, marginBottom: 8, cursor: 'pointer' });

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState({ text: '', ok: false });
  const navigate = useNavigate();

  const send = (path) =>
    fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password: password.trim() }),
    });

  const login = async () => {
    const r = await send('/api/auth/login');
    const data = await r.json();
    if (!r.ok) return setMsg({ text: data.error, ok: false });
    localStorage.setItem('token', data.token);
    navigate('/dashboard');
  };

  const register = async () => {
    const r = await send('/api/auth/register');
    const data = await r.json();
    setMsg(r.ok
      ? { text: 'Registered. Now click Sign In.', ok: true }
      : { text: data.error.includes('E11000') ? 'Email already registered. Click Sign In.' : data.error, ok: false });
  };

  return (
    <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 20, marginTop: 24 }}>
      <h3 style={{ textAlign: 'center' }}>Login</h3>
      <label>Email</label>
      <input style={input} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label>Password</label>
      <input type="password" style={input} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button style={btn('#1976d2')} onClick={login}>Sign In</button>
      <button style={btn('#607d8b')} onClick={register}>Register</button>
      <p style={{ color: msg.ok ? 'green' : 'red', fontSize: 13 }}>{msg.text}</p>
    </div>
  );
}

function Dashboard() {
  const token = localStorage.getItem('token');
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    fetch(API + '/api/profile', { headers: { Authorization: 'Bearer ' + token } })
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return null;
        }
        return r.json();
      })
      .then((p) => p && setProfile(p));
  }, []);

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div style={{ marginTop: 24 }}>
      <h3>Dashboard</h3>
      <p>{profile ? 'Welcome, ' + profile.email : 'Loading...'}</p>
      <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Logout</button>
    </div>
  );
}

export default function App() {
  return (
    <div style={{ fontFamily: 'Arial', maxWidth: 360, margin: '40px auto' }}>
      <h2 style={{ color: '#1a2f5a' }}>MERN Task App — Deployed</h2>
      <small>Secured with JWT authentication | Hosted on Render with CI/CD</small>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </div>
  );
}
