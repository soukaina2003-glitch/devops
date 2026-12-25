import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import settingsService from '../../services/settingsService';
import userService from '../../services/userService';
import { useSettings } from '../../hooks/useSettings';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';

const SettingsPage = () => {
  const { setSettings: setGlobalSettings } = useSettings();
  const toast = useToast();

  const [storeForm, setStoreForm] = useState({
    storeName: 'EcomFlow',
    storeLogoUrl: '',
    storeEmail: '',
    storeDescription: '',
    currency: 'MAD',
    language: 'fr',
    shippingFee: '0',
    freeShippingThreshold: '500',
    defaultLowStockThreshold: '10',
  });
  const [loading, setLoading] = useState(true);
  const [savingStore, setSavingStore] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    settingsService
      .getSettings()
      .then((data) => {
        setStoreForm({
          storeName: data.storeName || 'EcomFlow',
          storeLogoUrl: data.storeLogoUrl || '',
          storeEmail: data.storeEmail || '',
          storeDescription: data.storeDescription || '',
          currency: data.currency || 'MAD',
          language: data.language || 'fr',
          shippingFee: String(data.shippingFee ?? 0),
          freeShippingThreshold: String(data.freeShippingThreshold ?? 500),
          defaultLowStockThreshold: String(data.defaultLowStockThreshold ?? 10),
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveStore = async (e) => {
    e.preventDefault();
    setSavingStore(true);
    try {
      const updated = await settingsService.updateSettings({
        ...storeForm,
        shippingFee: Number(storeForm.shippingFee || 0),
        freeShippingThreshold: Number(storeForm.freeShippingThreshold || 0),
        defaultLowStockThreshold: parseInt(storeForm.defaultLowStockThreshold || '10', 10),
      });
      setGlobalSettings(updated);
      toast.success('Paramètres de la boutique enregistrés.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de sauvegarder les paramètres.');
    } finally {
      setSavingStore(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }
    setSavingPassword(true);
    try {
      await userService.changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Mot de passe modifié avec succès.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mot de passe actuel incorrect.');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="table" rows={5} />;

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Paramètres</h1>
          <p className="page-subtitle">Configuration générale de votre boutique et sécurité du compte.</p>
        </div>
      </div>

      <div className="grid-sidebar-split">
        {/* Store Settings */}
        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Store Settings</h3>
              <p className="ef-card-subtitle">Paramètres appliqués à la boutique et aux commandes</p>
            </div>
          </div>
          <form onSubmit={handleSaveStore} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="ef-form-grid">
              <div className="ef-field">
                <label className="ef-label">Nom de la boutique *</label>
                <input
                  type="text"
                  className="ef-input"
                  value={storeForm.storeName}
                  onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                  required
                />
              </div>
              <div className="ef-field">
                <label className="ef-label">Email de contact</label>
                <input
                  type="email"
                  className="ef-input"
                  value={storeForm.storeEmail}
                  onChange={(e) => setStoreForm({ ...storeForm, storeEmail: e.target.value })}
                />
              </div>
            </div>

            <div className="ef-field">
              <label className="ef-label">Logo URL</label>
              <input
                type="url"
                className="ef-input"
                placeholder="https://..."
                value={storeForm.storeLogoUrl}
                onChange={(e) => setStoreForm({ ...storeForm, storeLogoUrl: e.target.value })}
              />
            </div>

            <div className="ef-field">
              <label className="ef-label">Description de la boutique</label>
              <textarea
                className="ef-textarea"
                rows={2}
                value={storeForm.storeDescription}
                onChange={(e) => setStoreForm({ ...storeForm, storeDescription: e.target.value })}
              />
            </div>

            <div className="ef-form-grid">
              <div className="ef-field">
                <label className="ef-label">Devise</label>
                <select
                  className="ef-select"
                  value={storeForm.currency}
                  onChange={(e) => setStoreForm({ ...storeForm, currency: e.target.value })}
                >
                  <option value="MAD">MAD (Dirham Marocain)</option>
                </select>
              </div>
              <div className="ef-field">
                <label className="ef-label">Langue</label>
                <select
                  className="ef-select"
                  value={storeForm.language}
                  onChange={(e) => setStoreForm({ ...storeForm, language: e.target.value })}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <div className="ef-form-grid">
              <div className="ef-field">
                <label className="ef-label">Frais de livraison (MAD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="ef-input"
                  value={storeForm.shippingFee}
                  onChange={(e) => setStoreForm({ ...storeForm, shippingFee: e.target.value })}
                />
              </div>
              <div className="ef-field">
                <label className="ef-label">Seuil livraison gratuite (MAD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="ef-input"
                  value={storeForm.freeShippingThreshold}
                  onChange={(e) => setStoreForm({ ...storeForm, freeShippingThreshold: e.target.value })}
                />
              </div>
            </div>

            <div className="ef-field">
              <label className="ef-label">Seuil par défaut de stock faible</label>
              <input
                type="number"
                min="1"
                className="ef-input"
                value={storeForm.defaultLowStockThreshold}
                onChange={(e) => setStoreForm({ ...storeForm, defaultLowStockThreshold: e.target.value })}
              />
            </div>

            <div>
              <Button type="submit" variant="primary" icon={Save} loading={savingStore}>
                Enregistrer les paramètres
              </Button>
            </div>
          </form>
        </div>

        {/* Security */}
        <div className="ef-card">
          <div className="ef-card-header">
            <div>
              <h3 className="ef-card-title">Sécurité</h3>
              <p className="ef-card-subtitle">Changer le mot de passe administrateur</p>
            </div>
          </div>
          <form onSubmit={handleChangePassword} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="ef-field">
              <label className="ef-label">Mot de passe actuel *</label>
              <input
                type="password"
                className="ef-input"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="ef-field">
              <label className="ef-label">Nouveau mot de passe *</label>
              <input
                type="password"
                className="ef-input"
                minLength={6}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="ef-field">
              <label className="ef-label">Confirmer le mot de passe *</label>
              <input
                type="password"
                className="ef-input"
                minLength={6}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" variant="secondary" loading={savingPassword}>
              Mettre à jour le mot de passe
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
