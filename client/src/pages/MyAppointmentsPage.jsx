import { useCallback, useEffect, useState } from 'react';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

export default function MyAppointmentsPage() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMyAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/v1/appointments/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load appointments.');
      }
      setAppointments(Array.isArray(data) ? data : data.appointments || []);
    } catch (err) {
      setError(err.message || 'Unable to fetch your appointments.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchMyAppointments();
  }, [fetchMyAppointments]);

  const handleCancel = async (appointmentNo) => {
    try {
      const res = await fetch(`/api/v1/appointments/${appointmentNo}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not cancel appointment.');
      }
      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appointmentNo ? { ...item, status: 'cancelled' } : item
        )
      );
    } catch (err) {
      setError(err.message || 'Cancellation failed.');
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1>My Appointments</h1>
        <p className="page-subtitle">Track upcoming visits, consultation fees, and visit status.</p>
      </div>

      {loading && <div className="alert alert-info">Loading your appointments...</div>}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && appointments.length === 0 && (
        <div className="surface-card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            You have no appointments yet. Head to <strong>Book Appointment</strong> to schedule one.
          </p>
        </div>
      )}

      {!loading && appointments.length > 0 && (
        <div className="appointments-grid">
          {appointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorName || appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
