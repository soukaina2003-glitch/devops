import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layers, LogIn } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    username: localStorage.getItem('remember_username') || '',
    password: '',
  });
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem('remember_username'));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await login(formData.username.trim(), formData.password);
      if (rememberMe) {
        localStorage.setItem('remember_username', formData.username.trim());
      } else {
        localStorage.removeItem('remember_username');
      }
      toast.success(`Bienvenue ${data.fullName || data.username} !`);
      if (data.roles?.includes('ROLE_ADMIN')) {
        navigate('/admin');
      } else {
        navigate('/shop');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Identifiant ou mot de passe invalide.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 180px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="ef-card" style={{ width: '100%', maxWidth: 440, padding: 32 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 24 }}>
          <div className="store-brand-mark" style={{ width: 44, height: 44, marginBottom: 12 }}>
            <Layers size={22} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Connexion à EcomFlow</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            Accédez à votre espace client ou administrateur.
          </p>
        </div>

        {error && (
          <div className="ef-alert ef-alert-danger" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="ef-field">
            <label htmlFor="username" className="ef-label">Nom d&apos;utilisateur ou email</label>
            <input
              id="username"
              type="text"
              className="ef-input"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
              autoComplete="username"
            />
          </div>

          <div className="ef-field">
            <label htmlFor="password" className="ef-label">Mot de passe</label>
            <input
              id="password"
              type="password"
              className="ef-input"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              autoComplete="current-password"
            />
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Se souvenir de mon identifiant</span>
          </label>

          <Button type="submit" variant="primary" size="lg" block loading={loading} icon={LogIn}>
            Se connecter
          </Button>
        </form>

        <p className="text-muted" style={{ textAlign: 'center', marginTop: 20, fontSize: 13.5 }}>
          Pas encore de compte ?{' '}
          <Link to="/register" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
