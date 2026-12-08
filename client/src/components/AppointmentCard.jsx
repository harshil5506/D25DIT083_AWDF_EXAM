const STATUS_COLOR_MAP = {
  booked: {
    bg: 'var(--status-booked-bg)',
    text: '#52565e',
    dot: '#8a8f98',
    label: 'Booked',
    step: 1,
  },
  'checked-in': {
    bg: 'var(--status-checkedin-bg)',
    text: 'var(--status-checkedin-text)',
    dot: '#e0a100',
    label: 'Checked In',
    step: 2,
  },
  'in-consultation': {
    bg: 'var(--status-consultation-bg)',
    text: 'var(--status-consultation-text)',
    dot: '#3b7dd8',
    label: 'In Consultation',
    step: 3,
  },
  completed: {
    bg: 'var(--status-completed-bg)',
    text: 'var(--status-completed-text)',
    dot: '#2e8b57',
    label: 'Completed',
    step: 4,
  },
  cancelled: {
    bg: 'var(--status-cancelled-bg)',
    text: 'var(--status-cancelled-text)',
    dot: '#c8453b',
    label: 'Cancelled',
    step: 0,
  },
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  if (typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
    const [year, month, day] = rawDate.slice(0, 10).split('-');
    return `${day}/${month}/${year}`;
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusStyle = STATUS_COLOR_MAP[status] || {
    bg: 'var(--status-booked-bg)',
    text: '#52565e',
    dot: '#8a8f98',
    label: status || 'Unknown',
    step: 0,
  };

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <span className="appointment-no">{appointmentNo}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}
          >
            {statusStyle.label}
          </span>
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: '1.15rem', marginBottom: '0.15rem' }}>{doctorName}</h3>
      </div>

      {status !== 'cancelled' ? (
        <div className="stepper" aria-label="Appointment progress">
          {[1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={`step-dot ${statusStyle.step >= idx ? 'done' : ''}`}
            />
          ))}
        </div>
      ) : (
        <div
          style={{
            fontSize: '0.8rem',
            fontWeight: 600,
            color: 'var(--status-cancelled-text)',
          }}
        >
          Appointment cancelled — slot released
        </div>
      )}

      <div className="appointment-meta">
        <div>
          <span className="meta-label">Date</span>
          <span>{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span>{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span style={{ textTransform: 'capitalize' }}>{visitType}</span>
        </div>
        <div>
          <span className="meta-label">Fee</span>
          <span>₹{fee}</span>
        </div>
      </div>

      <div className="appointment-card-footer">
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {status === 'booked' ? 'Can be cancelled' : 'Status finalized'}
        </span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
