import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Save, LogOut, Package, Heart, User } from 'lucide-react';
import userService from '../../services/userService';
import wishlistService from '../../services/wishlistService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../hooks/useToast';
import ProductCard from '../../components/storefront/ProductCard';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';

const MyAccountPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const { logout, refreshUser } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      userService.getProfile(),
      wishlistService.getWishlist().catch(() => []),
    ])
      .then(([profile, wish]) => {
        setForm({
          username: profile.username || '',
          fullName: profile.fullName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          address: profile.address || '',
          city: profile.city || '',
          postalCode: profile.postalCode || '',
          country: profile.country || 'Maroc',
        });
        setWishlist(wish || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateProfile(form);
      refreshUser({ fullName: updated.fullName, email: updated.email });
      toast.success('Vos informations ont été mises à jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Les nouveaux mots de passe ne correspondent pas.');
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

  const handleRemoveWishlist = async (product) => {
    try {
      const list = await wishlistService.removeFromWishlist(product.id);
      setWishlist(list || []);
      toast.success('Produit retiré de vos favoris.');
    } catch {
      toast.error('Impossible de retirer ce produit.');
    }
  };

  if (loading) return <LoadingSkeleton variant="table" rows={5} />;

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Mon compte</h1>
          <p className="page-subtitle">@{form.username} • Gérez votre profil, vos adresses et vos favoris.</p>
        </div>
        <div className="page-actions">
          <Link to="/my-orders" className="ef-btn ef-btn-secondary ef-btn-sm">
            <Package size={15} /> Mes commandes
          </Link>
          <Button variant="danger" size="sm" icon={LogOut} onClick={() => { logout(); navigate('/login'); }}>
            Déconnexion
          </Button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <Button
          variant={activeTab === 'profile' ? 'primary' : 'secondary'}
          size="sm"
          icon={User}
          onClick={() => setSearchParams({ tab: 'profile' })}
        >
          Profil &amp; Sécurité
        </Button>
        <Button
          variant={activeTab === 'wishlist' ? 'primary' : 'secondary'}
          size="sm"
          icon={Heart}
          onClick={() => setSearchParams({ tab: 'wishlist' })}
        >
          Liste de souhaits ({wishlist.length})
        </Button>
      </div>

      {activeTab === 'wishlist' ? (
        wishlist.length === 0 ? (
          <div className="ef-card">
            <EmptyState
              icon={Heart}
              title="Votre liste de souhaits est vide"
              description="Ajoutez vos produits préférés depuis la boutique pour les retrouver ici."
              action={<Link to="/shop" className="ef-btn ef-btn-primary">Explorer la boutique</Link>}
            />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
            {wishlist.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={true}
                onToggleWishlist={handleRemoveWishlist}
                onAddToCart={(p) => {
                  const res = addItem(p, 1);
                  if (res.ok) toast.success(res.message);
                  else toast.warning(res.message);
                }}
              />
            ))}
          </div>
        )
      ) : (
        <div className="grid-sidebar-split">
          <div className="ef-card">
            <div className="ef-card-header">
              <h3 className="ef-card-title">Informations personnelles &amp; Adresse</h3>
            </div>
            <form onSubmit={handleSaveProfile} className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                    type="tel"
                    className="ef-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="ef-field">
                  <label className="ef-label">Pays</label>
                  <input
                    type="text"
                    className="ef-input"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
              </div>

              <div className="ef-field">
                <label className="ef-label">Adresse</label>
                <input
                  type="text"
                  className="ef-input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="ef-form-grid">
                <div className="ef-field">
                  <label className="ef-label">Ville</label>
                  <input
                    type="text"
                    className="ef-input"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div className="ef-field">
                  <label className="ef-label">Code postal</label>
                  <input
                    type="text"
                    className="ef-input"
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Button type="submit" variant="primary" icon={Save} loading={saving}>
                  Enregistrer les modifications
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
      )}
    </div>
  );
};

export default MyAccountPage;
