import { getStatusTone } from '../utils/formatters';

export default function StatusBadge({ status }) {
  if (!status) return <span className="badge badge-neutral">—</span>;
  const tone = getStatusTone(status);
  return <span className={`badge badge-${tone}`}>{String(status).replace(/_/g, ' ')}</span>;
}
