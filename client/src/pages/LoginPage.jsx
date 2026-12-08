import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return (
      <section className="surface-card" style={{ maxWidth: '480px', margin: '2rem auto' }}>
        <h1>Already Signed In</h1>
        <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
          You are currently logged in as <strong>{role}</strong>.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            navigate(role === 'admin' ? '/admin' : role === 'doctor' ? '/doctor' : '/book')
          }
        >
          Go to Dashboard
        </button>
      </section>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/v1/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      login({
        user: data.user,
        token: data.token,
        role: data.user?.role || data.role,
      });

      const userRole = data.user?.role || data.role;
      navigate(userRole === 'admin' ? '/admin' : userRole === 'doctor' ? '/doctor' : '/book');
    } catch (err) {
      setError(err.message || 'Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="surface-card" style={{ maxWidth: '480px', margin: '2rem auto' }}>
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <h1>Sign in to MediSlot</h1>
        <p className="page-subtitle">Book clinic visits, track queues, and manage consultations.</p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <div className="form-field">
          <label htmlFor="login-email" className="form-label">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="patient@medislot.in"
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="login-password" className="form-label">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
        New patient?{' '}
        <Link to="/register" style={{ color: 'var(--bg-primary)', fontWeight: 600, textDecoration: 'underline' }}>
          Create an account
        </Link>
      </p>
    </section>
  );
}
