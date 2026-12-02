const MAP = {
  Available: ['\uD83D\uDFE2', 'success'], Occupied: ['\uD83D\uDD34', 'danger'], Reserved: ['\uD83D\uDFE1', 'warning'],
  Active: ['\uD83D\uDD34', 'danger'], Completed: ['\u2705', 'success'],
};
export default function StatusBadge({ status }) {
  const [icon, tone] = MAP[status] || ['', 'secondary'];
  return <span className={`badge status-badge bg-${tone}-subtle text-${tone}-emphasis border border-${tone}-subtle`}>{icon} {status}</span>;
}
