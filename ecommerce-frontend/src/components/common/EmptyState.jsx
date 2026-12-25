import { Inbox } from 'lucide-react';

const EmptyState = ({ icon, title = 'Aucune donnée', description, action }) => {
  const IconComp = icon || Inbox;
  return (
    <div className="ef-state-box">
      <div className="ef-state-icon">
        <IconComp size={22} />
      </div>
      <h4 style={{ fontSize: 15, fontWeight: 600 }}>{title}</h4>
      {description && (
        <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', maxWidth: 420 }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
};

export default EmptyState;
