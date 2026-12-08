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

export default function AdminPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAdminData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const [reqRes, apptRes, docRes] = await Promise.all([
          fetch(apiUrl('/api/v1/admin/doctor-requests'), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl('/api/v1/admin/appointments'), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(apiUrl('/api/v1/doctors')),
        ]);

        if (reqRes.status === 401 || apptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const reqData = await reqRes.json();
        const apptData = await apptRes.json();
        const docData = await docRes.json();

        if (!reqRes.ok) throw new Error(reqData.message || 'Failed to load doctor requests.');
        if (!apptRes.ok) throw new Error(apptData.message || 'Failed to load clinic appointments.');

        setRequests(reqData.requests || []);
        setAppointments(apptData.appointments || []);
        if (docRes.ok) {
          setDoctors(docData.doctors || []);
        }
      } catch (err) {
        if (!silent) setError(err.message || 'Unable to load admin dashboard.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token, logout, navigate]
  );

  useEffect(() => {
    loadAdminData(false);
  }, [loadAdminData]);

  const handleDecision = async (userId, action) => {
    setError('');
    setNotice('');
    try {
      const res = await fetch(apiUrl(`/api/v1/admin/doctor-requests/${userId}/${action}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Could not ${action} request.`);
      }
      setRequests((prev) =>
        prev.map((r) => (r._id === userId ? { ...r, ...data.user } : r))
      );
      setNotice(
        `${data.user.name} has been ${action === 'approve' ? 'approved as Doctor' : 'rejected'}.`
      );
      loadAdminData(true);
    } catch (err) {
      setError(err.message || 'Action failed.');
    }
  };

  const advanceStatus = async (appt) => {
    const action = ACTION_MAP[appt.status];
    if (!action) return;
    setError('');
    try {
      const res = await fetch(
        apiUrl(`/api/v1/appointments/${appt._id || appt.appointmentNo}/status`),
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: action.next }),
        }
      );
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
      setError(err.message || 'Could not update appointment status.');
    }
  };

  const toggleAvailability = async (doctorId) => {
    setError('');
    try {
      const res = await fetch(apiUrl(`/api/v1/doctors/${doctorId}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not toggle availability.');
      }
      setDoctors((prev) => prev.map((d) => (d._id === doctorId ? data.doctor : d)));
    } catch (err) {
      setError(err.message || 'Could not toggle availability.');
    }
  };

  return (
    <section>
      <div
        className="page-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}
      >
        <div>
          <h1>Admin Control Panel</h1>
          <p className="page-subtitle">
            Approve doctor registrations, manage all clinic appointments, and control doctor availability.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => loadAdminData(false)}>
          Refresh All
        </button>
      </div>

      {loading && <div className="skeleton" style={{ height: '240px' }} />}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {!loading && (
        <>
          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 style={{ fontSize: '1.35rem' }}>Doctor Sign-Up Approvals</h2>
          </div>
          <div className="table-wrap" style={{ marginBottom: '2rem' }}>
            <table className="queue-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current Role</th>
                  <th>Approval Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.25rem' }}>
                      No doctor signup requests.
                    </td>
                  </tr>
                ) : (
                  requests.map((reqUser) => (
                    <tr key={reqUser._id}>
                      <td>{reqUser.name}</td>
                      <td>{reqUser.email}</td>
                      <td style={{ textTransform: 'capitalize' }}>{reqUser.role}</td>
                      <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                        {reqUser.doctorStatus}
                      </td>
                      <td>
                        {reqUser.doctorStatus === 'pending' ? (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ minHeight: '36px', padding: '0.3rem 0.8rem', fontSize: '0.82rem' }}
                              onClick={() => handleDecision(reqUser._id, 'approve')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline"
                              style={{ minHeight: '36px', padding: '0.3rem 0.8rem', fontSize: '0.82rem' }}
                              onClick={() => handleDecision(reqUser._id, 'reject')}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 style={{ fontSize: '1.35rem' }}>All Clinic Appointments (All Doctors & Patients)</h2>
          </div>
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
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.25rem' }}>
                      No clinic appointments found.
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

          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 style={{ fontSize: '1.35rem' }}>Doctor Availability</h2>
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
