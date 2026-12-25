const StatCard = ({ title, value, meta, icon: Icon, tone = 'primary', onClick }) => {
  return (
    <div
      className="ef-stat-card"
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      <div style={{ minWidth: 0 }}>
        <div className="ef-stat-label">{title}</div>
        <div className="ef-stat-value">{value}</div>
        {meta && <div className="ef-stat-meta">{meta}</div>}
      </div>
      {Icon && (
        <div className={`ef-stat-icon ${tone}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
