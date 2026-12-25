const LoadingSkeleton = ({ variant = 'table', rows = 5 }) => {
  if (variant === 'cards') {
    return (
      <div className="grid-kpi">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="ef-stat-card">
            <div style={{ flex: 1 }}>
              <div className="ef-skeleton" style={{ width: '50%', height: 12 }} />
              <div className="ef-skeleton" style={{ width: '70%', height: 28, marginTop: 10 }} />
              <div className="ef-skeleton" style={{ width: '40%', height: 11, marginTop: 8 }} />
            </div>
            <div className="ef-skeleton" style={{ width: 40, height: 40, borderRadius: 10 }} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'grid') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 20 }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="ef-card" style={{ overflow: 'hidden' }}>
            <div className="ef-skeleton" style={{ width: '100%', height: 190, borderRadius: 0 }} />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="ef-skeleton" style={{ width: '75%', height: 16 }} />
              <div className="ef-skeleton" style={{ width: '100%', height: 12 }} />
              <div className="ef-skeleton" style={{ width: '45%', height: 20, marginTop: 6 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="ef-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ef-skeleton" style={{ width: '100%', height: 40 }} />
      ))}
    </div>
  );
};

export default LoadingSkeleton;
