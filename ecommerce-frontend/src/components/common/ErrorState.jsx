import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

const ErrorState = ({ message = 'Une erreur est survenue lors du chargement.', onRetry }) => {
  return (
    <div className="ef-card">
      <div className="ef-state-box">
        <div className="ef-state-icon danger">
          <AlertCircle size={22} />
        </div>
        <h4 style={{ fontSize: 15, fontWeight: 600 }}>Erreur de chargement</h4>
        <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', maxWidth: 440 }}>{message}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry} icon={RefreshCw}>
            Réessayer
          </Button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;
