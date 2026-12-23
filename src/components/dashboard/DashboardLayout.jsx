import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { SynoxDB } from '../../lib/synoxDB';
import Logo from '../common/Logo';

const DashboardLayout = ({ children, sidebarOverride, onNotificationClick, customNotificationCount, disableProfileLink, notificationType = null }) => {
  const [isSidebarToggled, setIsSidebarToggled] = useState(false);
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const userId = sessionStorage.getItem('synox_user_id');
    if (!userId) {
      navigate('/login');
      return;
    }

    const loadData = async () => {
      const userData = await SynoxDB.getUserById(userId);
      setUser(userData);
      const notifs = await SynoxDB.getNotifications(userId, notificationType);
      setNotifications(notifs);
    };

    loadData();
    
    // Listen to global synoxDB updates
    window.addEventListener('synox_updated', loadData);

    // Add dashboard body class
    document.body.className = 'dashboard-body';
    
    return () => {
      window.removeEventListener('synox_updated', loadData);
      document.body.className = '';
    };
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/login');
  };

  const toggleSidebar = () => {
    setIsSidebarToggled(!isSidebarToggled);
  };

  if (!user) return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading your account…</span>
      </div>
    </div>
  );

  const menuItems = [
    { icon: 'fas fa-tachometer-alt', label: 'Dashboard', path: '/dashboard' },
    { icon: 'fas fa-exchange-alt', label: 'Transfers', path: '/dashboard/transfers' },
    { icon: 'fas fa-file-invoice', label: 'Statements', path: '/dashboard/statements' },
    { icon: 'fab fa-bitcoin', label: 'Crypto Investment', path: '/dashboard/crypto' },
    { icon: 'fas fa-cog', label: 'Settings', path: '/dashboard/settings' },
  ];

  return (
    <div id="wrapper" className={isSidebarToggled ? 'toggled' : ''}>
      {/* Mobile sidebar scrim. Sits above the sticky navbar (z 1020) and below
          the drawer (z 1045) so the whole page dims and any tap closes it.
          The dimming itself comes from `#wrapper.toggled::before`; this layer
          used to sit at z-index 999, under the navbar, leaving the top bar
          bright and unresponsive while the drawer was open. */}
      {isSidebarToggled && (
        <button
          type="button"
          className="sidebar-scrim d-lg-none"
          aria-label="Close menu"
          onClick={toggleSidebar}
        ></button>
      )}
      {/* Sidebar */}
      <nav id="sidebar-wrapper" aria-label="Main">
        <div className="sidebar-heading position-relative">
          <Logo variant="light" size="small" to="/dashboard" />
          <button className="close-menu-btn" id="close-menu" onClick={toggleSidebar} aria-label="Close menu">
            <i className="fas fa-times" aria-hidden="true"></i>
          </button>
        </div>
        <div 
          className="list-group list-group-flush mt-2" 
          style={{ flexGrow: 1 }}
          onClick={(e) => {
            if (e.target.closest('a, button')) {
              setIsSidebarToggled(false);
            }
          }}
        >
          {sidebarOverride ? (
            sidebarOverride
          ) : (
            <>
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarToggled(false)}
                  className={`list-group-item list-group-item-action py-3 px-4 fw-bold ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <i className={`${item.icon} me-3`} style={{ width: '24px', textAlign: 'center' }}></i> {item.label}
                </Link>
              ))}
              
              {/* These were `<a href="#">`: screen readers announced them as
                  links, and activating one by keyboard jumped to the top of
                  the page before the handler ran. */}
              <button type="button" onClick={() => { setIsSidebarToggled(false); if(window.Tawk_API){ window.Tawk_API.showWidget(); window.Tawk_API.maximize(); } }} className="list-group-item list-group-item-action py-3 px-4 fw-bold text-start" style={{ marginTop: 'auto' }}>
                <i className="fas fa-headset me-3" style={{ width: '24px', textAlign: 'center' }} aria-hidden="true"></i> Contact Support
              </button>
              <button type="button" onClick={handleLogout} className="list-group-item list-group-item-action py-3 px-4 fw-bold text-danger text-start">
                <i className="fas fa-sign-out-alt me-3" style={{ width: '24px', textAlign: 'center' }} aria-hidden="true"></i> Logout
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Page Content */}
      <div id="page-content-wrapper">
        <nav className="navbar navbar-expand-lg" id="main-navbar">
          <button 
            className="btn btn-link text-dark p-0 border-0" 
            id="menu-toggle" 
            onClick={toggleSidebar}
            aria-label={isSidebarToggled ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isSidebarToggled}
            style={{ fontSize: '1.5rem', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease' }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div className="ms-auto d-flex align-items-center">
            {/* Notification Bell */}
            {onNotificationClick ? (
              <button onClick={onNotificationClick} className="btn notification-btn" aria-label={`Notifications${customNotificationCount > 0 ? `, ${customNotificationCount} unread` : ''}`}>
                <i className="far fa-bell" style={{ fontSize: '1.2rem' }} aria-hidden="true"></i>
                {customNotificationCount > 0 && (
                  <span className="notification-badge" id="notif-badge"></span>
                )}
              </button>
            ) : (
              <Link to="/dashboard/notifications" className="btn notification-btn" aria-label={`Notifications${notifications.filter(n => !n.is_read).length > 0 ? `, ${notifications.filter(n => !n.is_read).length} unread` : ''}`}>
                <i className="far fa-bell" style={{ fontSize: '1.2rem' }} aria-hidden="true"></i>
                {notifications.filter(n => !n.is_read).length > 0 && (
                  <span className="notification-badge d-flex align-items-center justify-content-center fw-bold" id="notif-badge" style={{ backgroundColor: '#ff4b5c', color: 'white', fontSize: '0.65rem', width: '18px', height: '18px', position: 'absolute', top: '5px', right: '5px', borderRadius: '50%' }}>
                    {notifications.filter(n => !n.is_read).length}
                  </span>
                )}
              </Link>
            )}

            {/* User Profile */}
            <div className="ms-3">
              {disableProfileLink ? (
                <div className="d-flex align-items-center border-0 p-0" title="Personal Profile">
                  {user.profile_picture ? (
                    <img 
                      src={user.profile_picture} 
                      className="rounded-circle shadow-sm profile-img-display border border-light" 
                      style={{ width: '42px', height: '42px', objectFit: 'cover' }}
                      alt="Avatar"
                    />
                  ) : (
                    <div className="rounded-circle shadow-sm d-flex align-items-center justify-content-center bg-light border border-light" style={{ width: '42px', height: '42px' }}>
                      <i className="fas fa-user text-muted"></i>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/dashboard/profile" className="d-flex align-items-center bg-transparent border-0 p-0 text-decoration-none" title="Personal Profile">
                  {user.profile_picture ? (
                    <img 
                      src={user.profile_picture} 
                      className="rounded-circle shadow-sm profile-img-display hover-opacity-80 transition-all border border-light" 
                      style={{ width: '42px', height: '42px', objectFit: 'cover', cursor: 'pointer' }}
                      alt="Avatar"
                    />
                  ) : (
                    <div className="rounded-circle shadow-sm d-flex align-items-center justify-content-center bg-light hover-opacity-80 transition-all border border-light" style={{ width: '42px', height: '42px' }}>
                      <i className="fas fa-user text-muted"></i>
                    </div>
                  )}
                </Link>
              )}
            </div>
          </div>
        </nav>

        <main id="main-content" className="container-fluid p-3 p-md-4">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
