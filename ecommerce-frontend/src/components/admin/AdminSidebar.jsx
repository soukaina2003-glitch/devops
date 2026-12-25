import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Boxes,
  ArrowLeftRight,
  ShoppingCart,
  Users,
  BarChart3,
  Bell,
  Settings,
  UserCircle,
  Store,
  Layers,
  X,
} from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';

const NAV_GROUPS = [
  {
    label: 'Principal',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    ],
  },
  {
    label: 'Opérations',
    items: [
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { to: '/admin/stock-movements', label: 'Stock Movements', icon: ArrowLeftRight },
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/admin/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Analyse & Système',
    items: [
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/profile', label: 'Profile', icon: UserCircle },
    ],
  },
];

const AdminSidebar = ({ collapsed, mobileOpen, onCloseMobile, unreadCount = 0 }) => {
  const { settings } = useSettings();

  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="admin-sidebar-brand">
        <NavLink to="/admin" className="admin-brand-logo" onClick={onCloseMobile}>
          <div className="admin-brand-mark">
            <Layers size={18} />
          </div>
          {!collapsed && <span className="truncate">{settings.storeName || 'EcomFlow'}</span>}
        </NavLink>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="admin-sidebar-nav" aria-label="Navigation administrateur">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && <div className="admin-nav-section">{group.label}</div>}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={18} style={{ flexShrink: 0 }} />
                  {!collapsed && <span>{item.label}</span>}
                  {!collapsed && item.badgeKey === 'notifications' && unreadCount > 0 && (
                    <span className="admin-nav-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <NavLink
          to="/"
          className="admin-nav-link"
          onClick={onCloseMobile}
          title={collapsed ? 'Boutique en ligne' : undefined}
        >
          <Store size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Voir la boutique</span>}
        </NavLink>
      </div>
    </aside>
  );
};

export default AdminSidebar;
