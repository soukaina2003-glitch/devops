import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Search,
  ChevronRight,
  ChevronDown,
  User,
  Settings,
  Store,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const ROUTE_LABELS = {
  admin: 'Admin',
  products: 'Products',
  categories: 'Categories',
  inventory: 'Inventory',
  'stock-movements': 'Stock Movements',
  orders: 'Orders',
  customers: 'Customers',
  reports: 'Reports & Analytics',
  notifications: 'Notifications',
  settings: 'Settings',
  profile: 'Profile',
};

const AdminTopbar = ({ collapsed, onToggleCollapse, onOpenMobile, unreadCount = 0 }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const segments = location.pathname.split('/').filter(Boolean);
  const crumbs = segments.map((seg, idx) => {
    const path = `/${segments.slice(0, idx + 1).join('/')}`;
    const label = ROUTE_LABELS[seg] || (Number.isInteger(Number(seg)) ? `#${seg}` : seg);
    return { path, label };
  });

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (/^#?\d+$/.test(q)) {
      navigate(`/admin/orders?search=${encodeURIComponent(q.replace('#', ''))}`);
    } else {
      navigate(`/admin/products?search=${encodeURIComponent(q)}`);
    }
  };

  const displayName = user?.fullName || user?.username || 'Admin';
  const initials = displayName.slice(0, 2).toUpperCase();
  const roleLabel = user?.roles?.includes('ROLE_ADMIN') ? 'Administrateur' : 'Utilisateur';

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          type="button"
          className="ef-btn ef-btn-ghost ef-btn-icon"
          onClick={() => {
            if (window.innerWidth <= 960) {
              onOpenMobile();
            } else {
              onToggleCollapse();
            }
          }}
          aria-label="Basculer le menu"
        >
          {window.innerWidth <= 960 ? (
            <Menu size={20} />
          ) : collapsed ? (
            <PanelLeftOpen size={19} />
          ) : (
            <PanelLeftClose size={19} />
          )}
        </button>

        <nav className="admin-breadcrumbs" aria-label="Fil d'Ariane">
          {crumbs.map((c, idx) => (
            <span key={c.path} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {idx > 0 && <ChevronRight size={14} color="#94a3b8" />}
              {idx === crumbs.length - 1 ? (
                <strong>{c.label}</strong>
              ) : (
                <Link to={c.path}>{c.label}</Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="admin-topbar-right">
        <form onSubmit={handleGlobalSearch} className="admin-topbar-search">
          <div className="ef-search">
            <Search size={15} className="ef-search-icon" />
            <input
              type="search"
              className="ef-input"
              placeholder="Rechercher produit, SKU, #commande..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </form>

        <Link to="/admin/notifications" className="admin-notif-btn" aria-label="Notifications">
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="admin-notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </Link>

        <div className="admin-profile-trigger" ref={menuRef}>
          <button
            type="button"
            className="admin-profile-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
          >
            <div className="admin-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                initials
              )}
            </div>
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)' }}>{displayName}</div>
              <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{roleLabel}</div>
            </div>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {menuOpen && (
            <div className="admin-profile-menu">
              <button
                type="button"
                className="admin-profile-menu-item"
                onClick={() => { setMenuOpen(false); navigate('/admin/profile'); }}
              >
                <User size={15} /> Mon profil
              </button>
              <button
                type="button"
                className="admin-profile-menu-item"
                onClick={() => { setMenuOpen(false); navigate('/admin/settings'); }}
              >
                <Settings size={15} /> Paramètres
              </button>
              <button
                type="button"
                className="admin-profile-menu-item"
                onClick={() => { setMenuOpen(false); navigate('/'); }}
              >
                <Store size={15} /> Boutique client
              </button>
              <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '6px 0' }} />
              <button
                type="button"
                className="admin-profile-menu-item danger"
                onClick={() => { setMenuOpen(false); logout(); navigate('/login'); }}
              >
                <LogOut size={15} /> Déconnexion
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
