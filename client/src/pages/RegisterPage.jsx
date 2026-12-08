import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !email.trim() || !password) {
      setError('Name, email, and password are required.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/v1/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      const msg =
        data.user?.doctorStatus === 'pending'
          ? 'Doctor request submitted! An Admin must approve your account before you get Doctor access. Redirecting to sign in...'
          : 'Account created! Redirecting to sign in...';
      setSuccess(msg);
      setTimeout(() => navigate('/'), 1600);
    } catch (err) {
      setError(err.message || 'Unable to register right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="surface-card" style={{ maxWidth: '480px', margin: '1.5rem auto' }}>
      <div className="page-header" style={{ marginBottom: '1.25rem' }}>
        <h1>Create Account</h1>
        <p className="page-subtitle">Register as a patient or doctor to use MediSlot.</p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <div className="form-field">
          <label htmlFor="reg-name" className="form-label">
            Name
          </label>
          <input
            id="reg-name"
            type="text"
            className="form-control"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Sharma"
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="reg-email" className="form-label">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="reg-password" className="form-label">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            required
          />
        </div>

        <div className="form-field">
          <span className="form-label">Role</span>
          <div className="radio-group" role="radiogroup" aria-label="Account Role">
            <label className={`radio-pill ${role === 'patient' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="patient"
                checked={role === 'patient'}
                onChange={(e) => setRole(e.target.value)}
              />
              <span>Patient</span>
            </label>

            <label className={`radio-pill ${role === 'doctor' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="role"
                value="doctor"
                checked={role === 'doctor'}
                onChange={(e) => setRole(e.target.value)}
              />
              <span>Doctor (Requires Admin Approval)</span>
            </label>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
        Already have an account?{' '}
        <Link to="/" style={{ color: 'var(--bg-primary)', fontWeight: 600, textDecoration: 'underline' }}>
          Sign in
        </Link>
      </p>
    </section>
  );
}
