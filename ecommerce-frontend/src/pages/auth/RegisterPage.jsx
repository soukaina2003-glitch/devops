import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layers, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.username.trim().length < 3) {
      setError("Le nom d'utilisateur doit contenir au moins 3 caractères.");
      return;
    }
    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      await login(formData.username.trim(), formData.password);
      toast.success('Compte créé avec succès !');
      navigate('/shop');
    } catch (err) {
      setError(err.response?.data?.message || "Échec de l'inscription. Identifiant ou email déjà utilisé.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 180px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="ef-card" style={{ width: '100%', maxWidth: 460, padding: 32 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 24 }}>
          <div className="store-brand-mark" style={{ width: 44, height: 44, marginBottom: 12 }}>
            <Layers size={22} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Créer un compte client</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            Rejoignez EcomFlow pour commander et suivre vos livraisons.
          </p>
        </div>

        {error && (
          <div className="ef-alert ef-alert-danger" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ef-field">
            <label htmlFor="fullName" className="ef-label">Nom complet *</label>
            <input
              id="fullName"
              type="text"
              className="ef-input"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />
          </div>

          <div className="ef-field">
            <label htmlFor="username" className="ef-label">Nom d&apos;utilisateur *</label>
            <input
              id="username"
              type="text"
              className="ef-input"
              minLength={3}
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          <div className="ef-field">
            <label htmlFor="email" className="ef-label">Email *</label>
            <input
              id="email"
              type="email"
              className="ef-input"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          <div className="ef-form-grid">
            <div className="ef-field">
              <label htmlFor="password" className="ef-label">Mot de passe *</label>
              <input
                id="password"
                type="password"
                className="ef-input"
                minLength={6}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>
            <div className="ef-field">
              <label htmlFor="confirmPassword" className="ef-label">Confirmer *</label>
              <input
                id="confirmPassword"
                type="password"
                className="ef-input"
                minLength={6}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" block loading={loading} icon={UserPlus}>
            Créer mon compte
          </Button>
        </form>

        <p className="text-muted" style={{ textAlign: 'center', marginTop: 20, fontSize: 13.5 }}>
          Déjà inscrit ?{' '}
          <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
