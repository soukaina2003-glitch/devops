import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Layers,
  Search,
  ShoppingCart,
  User,
  Heart,
  ChevronDown,
  LayoutDashboard,
  Package,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useSettings } from '../../hooks/useSettings';
import categoryService from '../../services/categoryService';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const catRef = useRef(null);
  const accRef = useRef(null);

  useEffect(() => {
    let active = true;
    categoryService
      .getAll()
      .then((data) => {
        if (active) setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (catRef.current && !catRef.current.contains(e.target)) setCatMenuOpen(false);
      if (accRef.current && !accRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <header className="store-navbar">
      <div className="store-navbar-inner">
        <Link to="/" className="store-brand">
          <div className="store-brand-mark">
            {settings.storeLogoUrl ? (
              <img
                src={settings.storeLogoUrl}
                alt={settings.storeName}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 9 }}
              />
            ) : (
              <Layers size={18} />
            )}
          </div>
          <span>{settings.storeName || 'EcomFlow'}</span>
        </Link>

        <nav className="store-nav-links" aria-label="Navigation boutique">
          <NavLink to="/" end className={({ isActive }) => `store-nav-link ${isActive ? 'active' : ''}`}>
            Accueil
          </NavLink>
          <NavLink to="/shop" className={({ isActive }) => `store-nav-link ${isActive ? 'active' : ''}`}>
            Boutique
          </NavLink>

          <div style={{ position: 'relative' }} ref={catRef}>
            <button
              type="button"
              className="store-nav-link"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => setCatMenuOpen((o) => !o)}
            >
              Catégories <ChevronDown size={14} />
            </button>
            {catMenuOpen && (
              <div className="admin-profile-menu" style={{ left: 0, right: 'auto', width: 230 }}>
                <button
                  type="button"
                  className="admin-profile-menu-item"
                  onClick={() => { setCatMenuOpen(false); navigate('/shop'); }}
                >
                  Toutes les catégories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className="admin-profile-menu-item"
                    onClick={() => { setCatMenuOpen(false); navigate(`/shop?categoryId=${cat.id}`); }}
                  >
                    <span>{cat.name}</span>
                    {cat.productsCount !== undefined && (
                      <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                        {cat.productsCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <form onSubmit={handleSearchSubmit} className="store-search-form">
          <div className="ef-search">
            <Search size={15} className="ef-search-icon" />
            <input
              type="search"
              className="ef-input"
              placeholder="Rechercher des produits..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </form>

        <div className="store-nav-actions">
          {isAuthenticated() && (
            <Link to="/account?tab=wishlist" className="store-icon-btn" title="Favoris" aria-label="Favoris">
              <Heart size={17} />
            </Link>
          )}

          <Link to="/cart" className="store-icon-btn" aria-label="Panier">
            <ShoppingCart size={17} />
            <span>Panier</span>
            {itemCount > 0 && <span className="store-cart-badge">{itemCount}</span>}
          </Link>

          {isAuthenticated() ? (
            <div style={{ position: 'relative' }} ref={accRef}>
              <button
                type="button"
                className="store-icon-btn"
                onClick={() => setAccountOpen((o) => !o)}
              >
                <User size={17} />
                <span>{user?.fullName || user?.username}</span>
                <ChevronDown size={14} />
              </button>
              {accountOpen && (
                <div className="admin-profile-menu">
                  {isAdmin() && (
                    <button
                      type="button"
                      className="admin-profile-menu-item"
                      onClick={() => { setAccountOpen(false); navigate('/admin'); }}
                    >
                      <LayoutDashboard size={15} /> Admin Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-profile-menu-item"
                    onClick={() => { setAccountOpen(false); navigate('/my-orders'); }}
                  >
                    <Package size={15} /> Mes commandes
                  </button>
                  <button
                    type="button"
                    className="admin-profile-menu-item"
                    onClick={() => { setAccountOpen(false); navigate('/account'); }}
                  >
                    <User size={15} /> Mon compte
                  </button>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '6px 0' }} />
                  <button
                    type="button"
                    className="admin-profile-menu-item danger"
                    onClick={() => { setAccountOpen(false); logout(); navigate('/login'); }}
                  >
                    <LogOut size={15} /> Déconnexion
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 6 }}>
              <Link to="/login" className="ef-btn ef-btn-secondary ef-btn-sm">
                Connexion
              </Link>
              <Link to="/register" className="ef-btn ef-btn-primary ef-btn-sm">
                Inscription
              </Link>
            </div>
          )}

          <button
            type="button"
            className="store-icon-btn store-mobile-toggle"
            onClick={() => setMobileOpen((m) => !m)}
            aria-label="Menu mobile"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            background: '#ffffff',
            borderBottom: '1px solid var(--color-border)',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <form onSubmit={handleSearchSubmit}>
            <div className="ef-search">
              <Search size={15} className="ef-search-icon" />
              <input
                type="search"
                className="ef-input"
                placeholder="Rechercher des produits..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </form>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/" className="store-nav-link" onClick={() => setMobileOpen(false)}>Accueil</Link>
            <Link to="/shop" className="store-nav-link" onClick={() => setMobileOpen(false)}>Boutique</Link>
            <Link to="/cart" className="store-nav-link" onClick={() => setMobileOpen(false)}>Panier ({itemCount})</Link>
            {isAuthenticated() && (
              <>
                <Link to="/my-orders" className="store-nav-link" onClick={() => setMobileOpen(false)}>Mes commandes</Link>
                <Link to="/account" className="store-nav-link" onClick={() => setMobileOpen(false)}>Mon compte</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
