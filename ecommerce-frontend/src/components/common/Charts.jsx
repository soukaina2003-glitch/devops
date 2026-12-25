import { useState } from 'react';

export const AreaLineChart = ({ data = [], valueKey = 'value', labelKey = 'label', color = '#2563eb', formatValue, height = 220 }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data.length) {
    return <p className="text-muted" style={{ textAlign: 'center', padding: '40px 0' }}>Aucune donnée disponible</p>;
  }

  const width = 620;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const values = data.map((d) => Number(d[valueKey] || 0));
  const maxVal = Math.max(...values, 1);

  const points = data.map((d, i) => {
    const x = padLeft + (data.length === 1 ? chartW / 2 : (i / (data.length - 1)) * chartW);
    const y = padTop + chartH - (Number(d[valueKey] || 0) / maxVal) * chartH;
    return { x, y, item: d, val: Number(d[valueKey] || 0) };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  const gradientId = `ef-area-${color.replace('#', '')}`;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLines.map((ratio, idx) => {
          const y = padTop + chartH * (1 - ratio);
          const labelVal = Math.round(maxVal * ratio);
          return (
            <g key={idx}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="#94a3b8">
                {labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p, idx) => (
          <g key={idx}>
            {(idx % Math.ceil(data.length / 6) === 0 || idx === data.length - 1) && (
              <text x={p.x} y={height - 10} textAnchor="middle" fontSize="10.5" fill="#64748b">
                {String(p.item[labelKey]).slice(-5)}
              </text>
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5.5 : 3.5}
              fill="#ffffff"
              stroke={color}
              strokeWidth="2.2"
              style={{ cursor: 'pointer', transition: 'r 120ms ease' }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: '#0f172a',
            color: '#fff',
            padding: '6px 10px',
            borderRadius: 8,
            fontSize: 12,
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)',
          }}
        >
          <div style={{ color: '#cbd5e1', fontSize: 11 }}>{points[hoveredIdx].item[labelKey]}</div>
          <strong>
            {formatValue ? formatValue(points[hoveredIdx].val) : points[hoveredIdx].val}
          </strong>
        </div>
      )}
    </div>
  );
};

export const SimpleBarChart = ({ data = [], valueKey = 'value', labelKey = 'label', color = '#2563eb', formatValue, height = 220 }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data.length) {
    return <p className="text-muted" style={{ textAlign: 'center', padding: '40px 0' }}>Aucune donnée disponible</p>;
  }

  const width = 620;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => Number(d[valueKey] || 0)), 1);
  const slotW = chartW / data.length;
  const barW = Math.min(34, Math.max(12, slotW * 0.56));

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = padTop + chartH * (1 - ratio);
          return (
            <g key={idx}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padLeft - 6} y={y + 4} textAnchor="end" fontSize="10.5" fill="#94a3b8">
                {Math.round(maxVal * ratio)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const val = Number(d[valueKey] || 0);
          const barH = (val / maxVal) * chartH;
          const x = padLeft + i * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - barH;
          const active = hoveredIdx === i;
          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, 2)}
                rx="4"
                fill={color}
                opacity={active ? 1 : 0.84}
              />
              <text x={x + barW / 2} y={height - 10} textAnchor="middle" fontSize="10.5" fill="#64748b">
                {String(d[labelKey]).length > 10 ? `${String(d[labelKey]).slice(0, 9)}…` : d[labelKey]}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: '#0f172a',
            color: '#fff',
            padding: '6px 10px',
            borderRadius: 8,
            fontSize: 12,
            pointerEvents: 'none',
          }}
        >
          <div style={{ color: '#cbd5e1', fontSize: 11 }}>{data[hoveredIdx][labelKey]}</div>
          <strong>{formatValue ? formatValue(data[hoveredIdx][valueKey]) : data[hoveredIdx][valueKey]}</strong>
        </div>
      )}
    </div>
  );
};

export const DonutChart = ({ segments = [], size = 170 }) => {
  const total = segments.reduce((sum, s) => sum + Number(s.value || 0), 0);
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const arcs = segments.reduce((acc, seg) => {
    const val = Number(seg.value || 0);
    const pct = total > 0 ? val / total : 0;
    const dash = pct * circumference;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      ...seg,
      val,
      dash,
      offset: prevOffset,
      nextOffset: prevOffset + dash,
    });
    return acc;
  }, []);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            arcs.map((seg, i) => (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                strokeDashoffset={-seg.offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            ))}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <strong style={{ fontSize: 22, lineHeight: 1 }}>{total}</strong>
          <span style={{ fontSize: 11.5, color: 'var(--color-text-secondary)', marginTop: 4 }}>Total</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 160 }}>
        {segments.map((seg, i) => {
          const pct = total > 0 ? Math.round((Number(seg.value || 0) / total) * 100) : 0;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{seg.label}</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {seg.value} <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
