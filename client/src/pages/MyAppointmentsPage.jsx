import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { apiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    async function fetchMyAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(apiUrl('/api/v1/appointments/my'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!res.ok) {
          throw new Error('Unable to load your appointments. Please try again.');
        }
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.appointments || [];
        if (!ignore) {
          setAppointments(list);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    const id = target?._id || appointmentNo;

    try {
      const res = await fetch(apiUrl(`/api/v1/appointments/${id}/cancel`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not cancel appointment.');
      }

      const updated = data.appointment || data;
      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appointmentNo
            ? { ...item, ...updated, status: updated.status || 'cancelled' }
            : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not cancel appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <section>
      <div className="page-header">
        <h1>My Appointments</h1>
        <p className="page-subtitle">Track upcoming visits, consultation fees, and visit status.</p>
      </div>

      <div
        className="surface-card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
        }}
      >
        <div className="form-field" style={{ minWidth: '180px', flex: '1 1 180px' }}>
          <label htmlFor="status-filter" className="form-label">
            Status
          </label>
          <select
            id="status-filter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field" style={{ minWidth: '180px', flex: '1 1 180px' }}>
          <label htmlFor="visit-type-filter" className="form-label">
            Visit Type
          </label>
          <select
            id="visit-type-filter"
            className="form-control"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && (
        <div className="appointments-grid" aria-label="Loading appointments">
          <div className="skeleton" style={{ height: '210px' }} />
          <div className="skeleton" style={{ height: '210px' }} />
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="surface-card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            {appointments.length === 0
              ? 'You have no appointments yet. Head to Book Appointment to schedule one.'
              : 'No appointments match the selected filters.'}
          </p>
        </div>
      )}

      {!loading && filteredAppointments.length > 0 && (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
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
