import { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import adminService from '../../services/adminService';
import './AdminLayout.css';

const AdminLayout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    try {
      const data = await adminService.getUnreadNotificationsCount();
      setUnreadCount(data?.unreadCount ?? 0);
    } catch {
      // ignore background notification poll errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminService
      .getUnreadNotificationsCount()
      .then((data) => {
        if (active) setUnreadCount(data?.unreadCount ?? 0);
      })
      .catch(() => {});

    const interval = window.setInterval(loadUnreadCount, 60000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [loadUnreadCount]);

  return (
    <div className="admin-shell">
      <div
        className={`admin-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />
      <AdminSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadCount={unreadCount}
      />
      <div className={`admin-main ${collapsed ? 'collapsed' : ''}`}>
        <AdminTopbar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onOpenMobile={() => setMobileOpen(true)}
          unreadCount={unreadCount}
        />
        <main className="admin-content">
          {children || <Outlet context={{ refreshUnreadCount: loadUnreadCount }} />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
