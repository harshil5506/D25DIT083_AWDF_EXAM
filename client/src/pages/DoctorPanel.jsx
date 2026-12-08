import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

const ACTION_MAP = {
  booked: { next: 'checked-in', label: 'Check in' },
  'checked-in': { next: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { next: 'completed', label: 'Complete' },
};

function formatDate(rawDate) {
  if (!rawDate) return '—';
  const iso = String(rawDate).slice(0, 10);
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [myDoctor, setMyDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const [queueRes, doctorsRes] = await Promise.all([
          fetch(apiUrl('/api/v1/appointments/queue'), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl('/api/v1/doctors')),
        ]);

        if (queueRes.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const queueData = await queueRes.json();
        if (!queueRes.ok) {
          throw new Error(queueData.message || 'Unable to load your patient queue.');
        }
        setAppointments(Array.isArray(queueData) ? queueData : queueData.appointments || []);

        if (doctorsRes.ok) {
          const docData = await doctorsRes.json();
          const list = docData.doctors || [];
          const matched = list.find(
            (d) =>
              (d.userId && user?.id && d.userId === user.id) ||
              (user?.name && d.name === user.name)
          );
          setMyDoctor(matched || null);
        }
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Unable to load your patient queue.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, user, logout, navigate]
  );

  useEffect(() => {
    loadQueue(false);
    const timer = setInterval(() => {
      loadQueue(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [loadQueue]);

  const advanceStatus = async (appt) => {
    const action = ACTION_MAP[appt.status];
    if (!action) return;

    try {
      const res = await fetch(apiUrl(`/api/v1/appointments/${appt._id || appt.appointmentNo}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: action.next }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed.');
      }
      setAppointments((prev) =>
        prev.map((item) =>
          item.appointmentNo === appt.appointmentNo ? { ...item, status: action.next } : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  };

  const toggleMyAvailability = async () => {
    if (!myDoctor?._id) return;
    try {
      const res = await fetch(apiUrl(`/api/v1/doctors/${myDoctor._id}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not update availability.');
      }
      setMyDoctor(data.doctor);
    } catch (err) {
      setError(err.message || 'Could not update availability.');
    }
  };

  return (
    <section>
      <div
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}
      >
        <div>
          <h1>My Patient Queue</h1>
          <p className="page-subtitle">
            Showing only patients booked with {user?.name || 'you'} (auto-refreshes every 5s).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {myDoctor && (
            <button type="button" className="btn btn-outline" onClick={toggleMyAvailability}>
              {myDoctor.isAvailable ? 'Status: Available (Set Unavailable)' : 'Status: Unavailable (Set Available)'}
            </button>
          )}
          <button type="button" className="btn btn-outline" onClick={() => loadQueue(false)}>
            Refresh Queue
          </button>
        </div>
      </div>

      {loading && <div className="skeleton" style={{ height: '220px' }} />}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && (
        <div className="table-wrap">
          <table className="queue-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Appointment</th>
                <th>Patient</th>
                <th>Visit Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem' }}>
                    No appointments booked with you yet.
                  </td>
                </tr>
              ) : (
                appointments.map((appt) => {
                  const action = ACTION_MAP[appt.status];
                  return (
                    <tr key={appt._id || appt.appointmentNo}>
                      <td>{formatDate(appt.date)}</td>
                      <td>{appt.timeSlot}</td>
                      <td>{appt.appointmentNo}</td>
                      <td>{appt.patientName || appt.patientId?.name || 'Patient'}</td>
                      <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                      <td>{appt.status}</td>
                      <td>
                        {action && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ minHeight: '36px', padding: '0.35rem 0.8rem', fontSize: '0.82rem' }}
                            onClick={() => advanceStatus(appt)}
                          >
                            {action.label}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
