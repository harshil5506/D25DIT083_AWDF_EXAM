import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUrl } from '../config/api';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const pastLastSlot = now.getHours() > 12 || (now.getHours() === 12 && now.getMinutes() >= 30);
    const target = pastLastSlot ? new Date(now.getTime() + 86400000) : now;
    return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(
      target.getDate()
    ).padStart(2, '0')}`;
  });
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await fetch(apiUrl('/api/v1/doctors'), {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors.');
        }
        const list = Array.isArray(data) ? data : data.doctors || [];
        if (!ignore) {
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable !== false);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id || firstAvailable.id || '');
          } else if (list.length > 0) {
            setDoctorId(list[0]._id || list[0].id || '');
          }
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(err.message || 'Could not fetch doctor list.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const selectedDoctor = doctors.find((doc) => (doc._id || doc.id) === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (!doctorId || !date || !timeSlot) {
      setSubmitError('Please select a doctor, date, and time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/v1/appointments'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (res.status === 409) {
        throw new Error(data.message || 'That slot was just taken, please pick another.');
      }
      if (!res.ok) {
        throw new Error(data.message || 'Could not book appointment.');
      }

      const apptNo = data.appointment?.appointmentNo || data.appointmentNo || 'Confirmed';
      setSubmitSuccess(`Appointment ${apptNo} booked! Payable fee: ₹${payableFee}`);
    } catch (err) {
      setSubmitError(err.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p className="page-subtitle">
          Select a specialist, choose your preferred time slot, and pick in-person or video (20% off).
        </p>
      </div>

      {loadingDoctors ? (
        <div className="skeleton" style={{ maxWidth: '660px', height: '320px' }} />
      ) : (
        <div className="surface-card" style={{ maxWidth: '660px' }}>
          {doctorsError && (
            <div className="alert alert-error" role="alert">
              {doctorsError}
            </div>
          )}
          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}
          {submitSuccess && (
            <div className="alert alert-success" role="status">
              {submitSuccess}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-field">
              <label htmlFor="doctor-select" className="form-label">
                Doctor
              </label>
              <select
                id="doctor-select"
                className="form-control"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                disabled={doctors.length === 0}
                required
              >
                {doctors.length === 0 ? (
                  <option value="">No doctors available</option>
                ) : (
                  doctors.map((doc) => {
                    const id = doc._id || doc.id;
                    return (
                      <option key={id} value={id} disabled={doc.isAvailable === false}>
                        {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                        {doc.isAvailable === false ? ' [Unavailable]' : ''}
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="appointment-date" className="form-label">
                Date
              </label>
              <input
                id="appointment-date"
                type="date"
                className="form-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <span className="form-label">Time Slot</span>
              <div className="slot-grid" role="group" aria-label="Available time slots">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`slot-btn ${timeSlot === slot ? 'selected' : ''}`}
                    onClick={() => setTimeSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span className="form-label">Visit Type</span>
              <div className="radio-group" role="radiogroup" aria-label="Visit Type">
                <label className={`radio-pill ${visitType === 'in-person' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>In-Person</span>
                </label>

                <label className={`radio-pill ${visitType === 'video' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>Video (20% off)</span>
                </label>
              </div>
            </div>

            <div className="fee-banner" aria-live="polite">
              <div>
                <span className="meta-label">Consultation Summary</span>
                <span style={{ fontWeight: 600 }}>Payable fee: ₹{payableFee}</span>
              </div>
              <span className="fee-amount">₹{payableFee}</span>
            </div>

            <button
              type="submit"
              className="btn btn-accent"
              disabled={submitting || !doctorId || selectedDoctor?.isAvailable === false}
            >
              {submitting ? 'Confirming...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
