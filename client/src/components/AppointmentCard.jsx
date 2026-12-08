const STATUS_COLOR_MAP = {
  booked: {
    bg: 'var(--status-booked-bg)',
    text: 'var(--status-booked-text)',
    label: 'Booked',
  },
  'checked-in': {
    bg: 'var(--status-checkedin-bg)',
    text: 'var(--status-checkedin-text)',
    label: 'Checked In',
  },
  'in-consultation': {
    bg: 'var(--status-consultation-bg)',
    text: 'var(--status-consultation-text)',
    label: 'In Consultation',
  },
  completed: {
    bg: 'var(--status-completed-bg)',
    text: 'var(--status-completed-text)',
    label: 'Completed',
  },
  cancelled: {
    bg: 'var(--status-cancelled-bg)',
    text: 'var(--status-cancelled-text)',
    label: 'Cancelled',
  },
};

function formatDateDDMMYYYY(rawDate) {
  if (!rawDate) return '—';
  // Handle YYYY-MM-DD directly to avoid timezone shifts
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
    bg: 'var(--status-cancelled-bg)',
    text: 'var(--status-cancelled-text)',
    label: status || 'Unknown',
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
        <h3 style={{ fontSize: '1.15rem', marginBottom: '0.2rem' }}>{doctorName}</h3>
      </div>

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
          {status === 'booked' ? 'Eligible for cancellation' : 'Status locked'}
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
