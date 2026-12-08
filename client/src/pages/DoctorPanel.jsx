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
  const [doctors, setDoctors] = useState([]);
  const [scopeFilter, setScopeFilter] = useState('all');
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
          throw new Error(queueData.message || 'Unable to load clinic queue.');
        }
        setAppointments(Array.isArray(queueData) ? queueData : queueData.appointments || []);

        if (doctorsRes.ok) {
          const docData = await doctorsRes.json();
          setDoctors(Array.isArray(docData) ? docData : docData.doctors || []);
        }
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Unable to load clinic queue.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, logout, navigate]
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

  const toggleAvailability = async (doctorId) => {
    try {
      const res = await fetch(apiUrl(`/api/v1/doctors/${doctorId}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not update availability.');
      }
      setDoctors((prev) =>
        prev.map((doc) => (doc._id === doctorId ? data.doctor : doc))
      );
    } catch (err) {
      setError(err.message || 'Could not update doctor availability.');
    }
  };

  const visibleAppointments =
    scopeFilter === 'mine' && user?.name
      ? appointments.filter((a) => (a.doctorName || a.doctorId?.name) === user.name)
      : appointments;

  return (
    <section>
      <div
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}
      >
        <div>
          <h1>Doctor Queue</h1>
          <p className="page-subtitle">
            Live clinic queue (auto-refreshes every 5s) — advance appointments through each visit stage.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Queue filter"
            className="form-control"
            style={{ width: 'auto', minWidth: '200px' }}
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
          >
            <option value="all">All Clinic Appointments</option>
            <option value="mine">My Patients Only</option>
          </select>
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
        <>
          <div className="table-wrap" style={{ marginBottom: '2rem' }}>
            <table className="queue-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Appointment</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Visit Type</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem' }}>
                      No appointments in queue.
                    </td>
                  </tr>
                ) : (
                  visibleAppointments.map((appt) => {
                    const action = ACTION_MAP[appt.status];
                    return (
                      <tr key={appt._id || appt.appointmentNo}>
                        <td>{formatDate(appt.date)}</td>
                        <td>{appt.timeSlot}</td>
                        <td>{appt.appointmentNo}</td>
                        <td>{appt.patientName || appt.patientId?.name || 'Patient'}</td>
                        <td>{appt.doctorName || appt.doctorId?.name || 'Doctor'}</td>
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

          <div className="page-header" style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.35rem' }}>Doctor Availability</h2>
            <p className="page-subtitle">
              Toggle availability (invalidates cached doctor list automatically).
            </p>
          </div>

          <div className="table-wrap">
            <table className="queue-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc._id}>
                    <td>{doc.name}</td>
                    <td>{doc.specialization}</td>
                    <td>₹{doc.consultationFee}</td>
                    <td>{doc.isAvailable ? 'Available' : 'Unavailable'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ minHeight: '36px', padding: '0.35rem 0.8rem', fontSize: '0.82rem' }}
                        onClick={() => toggleAvailability(doc._id)}
                      >
                        {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
