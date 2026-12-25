import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, LogOut } from 'lucide-react';
import userService from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import { formatDate } from '../../utils/formatPrice';

const AdminProfilePage = () => {
  const { logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', avatarUrl: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    userService
      .getProfile()
      .then((data) => {
        setProfile(data);
        setForm({
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || '',
          avatarUrl: data.avatarUrl || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateProfile(form);
      setProfile(updated);
      refreshUser({ fullName: updated.fullName, email: updated.email, avatarUrl: updated.avatarUrl });
      toast.success('Profil mis à jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de mettre à jour le profil.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      await userService.changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Mot de passe mis à jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mot de passe actuel incorrect.');
    }
  };

  if (loading) return <LoadingSkeleton variant="table" rows={5} />;

  const initials = (profile?.fullName || profile?.username || 'AD').slice(0, 2).toUpperCase();

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Mon Profil</h1>
          <p className="page-subtitle">Gérez vos informations personnelles et votre mot de passe.</p>
        </div>
        <Button variant="danger" size="sm" icon={LogOut} onClick={() => { logout(); navigate('/login'); }}>
          Déconnexion
        </Button>
      </div>

      <div className="grid-sidebar-split">
        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Informations personnelles</h3>
          </div>
          <form onSubmit={handleSaveProfile} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div className="admin-avatar" style={{ width: 64, height: 64, fontSize: 22 }}>
                {form.avatarUrl ? (
                  <img src={form.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{profile?.fullName || profile?.username}</div>
                <div className="text-muted" style={{ fontSize: 13 }}>{profile?.email}</div>
                <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
                  {(profile?.roles || []).map((r) => (
                    <StatusBadge key={r} status="ACTIVE" label={r} />
                  ))}
                  <span className="text-muted" style={{ fontSize: 12 }}>
                    Membre depuis {formatDate(profile?.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="ef-form-grid">
              <div className="ef-field">
                <label className="ef-label">Nom complet</label>
                <input
                  type="text"
                  className="ef-input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="ef-field">
                <label className="ef-label">Email *</label>
                <input
                  type="email"
                  className="ef-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="ef-form-grid">
              <div className="ef-field">
                <label className="ef-label">Téléphone</label>
                <input
                  type="text"
                  className="ef-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="ef-field">
                <label className="ef-label">Photo URL</label>
                <input
                  type="url"
                  className="ef-input"
                  placeholder="https://..."
                  value={form.avatarUrl}
                  onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Button type="submit" variant="primary" icon={Save} loading={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        </div>

        <div className="ef-card">
          <div className="ef-card-header">
            <h3 className="ef-card-title">Changer le mot de passe</h3>
          </div>
          <form onSubmit={handlePasswordSubmit} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="ef-field">
              <label className="ef-label">Mot de passe actuel *</label>
              <input
                type="password"
                className="ef-input"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="ef-field">
              <label className="ef-label">Nouveau mot de passe *</label>
              <input
                type="password"
                className="ef-input"
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="ef-field">
              <label className="ef-label">Confirmer *</label>
              <input
                type="password"
                className="ef-input"
                minLength={6}
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" variant="secondary">Mettre à jour</Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminProfilePage;
