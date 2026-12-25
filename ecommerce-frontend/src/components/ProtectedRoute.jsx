import { Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import LoadingSkeleton from './common/LoadingSkeleton';
import Button from './common/Button';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: 32 }}>
        <LoadingSkeleton variant="cards" rows={4} />
      </div>
    );
  }

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin()) {
    return (
      <div style={{ maxWidth: 480, margin: '80px auto', padding: 20 }}>
        <div className="ef-card">
          <div className="ef-state-box">
            <div className="ef-state-icon danger">
              <ShieldAlert size={24} />
            </div>
            <h3>Accès refusé</h3>
            <p className="text-muted">
              Vous n&apos;avez pas les autorisations administrateur requises pour accéder à cette page.
            </p>
            <Button variant="primary" onClick={() => window.history.back()}>
              Retour
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
