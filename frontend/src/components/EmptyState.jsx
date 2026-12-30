import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="empty-state">
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: '#f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#64748b',
        }}
      >
        <Icon size={26} />
      </div>
      <h4 style={{ fontSize: '1rem' }}>{title}</h4>
      {description && <p className="text-sm text-muted" style={{ maxWidth: 380 }}>{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
