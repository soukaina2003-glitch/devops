import { useState } from 'react';
import { Package } from 'lucide-react';

const ImageWithFallback = ({ src, alt, className = '', style }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-surface-subtle)',
          color: 'var(--color-text-muted)',
          ...style,
        }}
        aria-label={alt}
      >
        <Package size={24} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setFailed(true)}
    />
  );
};

export default ImageWithFallback;
