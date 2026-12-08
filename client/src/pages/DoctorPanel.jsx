import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/v1/appointments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load clinic queue.');
      }
      setAppointments(Array.isArray(data) ? data : data.appointments || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch clinic queue.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const advanceStatus = async (appt) => {
    const nextStatus = NEXT_STATUS[appt.status];
    if (!nextStatus) return;

    try {
      const res = await fetch(`/api/v1/appointments/${appt._id || appt.appointmentNo}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed.');
      }
      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appt.appointmentNo ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="page-subtitle">
          Manage today&apos;s patient queue and move appointments through consultation stages.
        </p>
      </div>

      {loading && <div className="alert alert-info">Loading patient queue...</div>}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && appointments.length === 0 && !error && (
        <div className="surface-card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No appointments in the queue.</p>
        </div>
      )}

      {!loading && appointments.length > 0 && (
        <div className="appointments-grid">
          {appointments.map((appt) => {
            const nextStatus = NEXT_STATUS[appt.status];
            return (
              <article key={appt._id || appt.appointmentNo} className="surface-card">
                <div className="appointment-card-top" style={{ marginBottom: '0.6rem' }}>
                  <span className="appointment-no">{appt.appointmentNo}</span>
                  <span className="status-pill" style={{ background: 'var(--bg-subtle)' }}>
                    {appt.status}
                  </span>
                </div>
                <p style={{ marginBottom: '0.4rem', fontWeight: 600 }}>
                  {appt.patientId?.name || appt.patientName || 'Patient'}
                </p>
                <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {appt.timeSlot} · {appt.visitType} · ₹{appt.fee}
                </p>
                {nextStatus && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => advanceStatus(appt)}
                  >
                    Move to {nextStatus}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
