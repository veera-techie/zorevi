import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, CalendarCheck2, Wallet, Star, Bell,
  Settings, LogOut, Shirt, ArrowRight, X, MessageSquare, UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { normalizeBookingStatusKey } from '../../utils';
import './Sidebar.css';

export default function DesignerSidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const { getUnreadCount, bookings } = useApp();
  const navigate = useNavigate();

  const pendingRequestsCount = (bookings || []).filter(
    (b) => normalizeBookingStatusKey(b.status) === 'pending'
  ).length;

  const navItems = [
    { label: 'Dashboard', path: '/personal-stylist', icon: LayoutDashboard, end: true },
    { label: 'Bookings', path: '/personal-stylist/bookings', icon: CalendarCheck2 },
    { label: 'Client Requests', path: '/personal-stylist/booking-requests', icon: CalendarCheck2, badge: pendingRequestsCount },
    { label: 'Schedule', path: '/personal-stylist/availability', icon: CalendarDays },
    { label: 'Services', path: '/personal-stylist/services', icon: Shirt },
    { label: 'Portfolio', path: '/personal-stylist/portfolio', icon: UserRound },
    { label: 'Earnings', path: '/personal-stylist/earnings', icon: Wallet },
    { label: 'Reviews', path: '/personal-stylist/reviews', icon: Star },
    { label: 'Messages', path: '/personal-stylist/messages', icon: MessageSquare },
    { label: 'Notifications', path: '/personal-stylist/notifications', icon: Bell, badge: getUnreadCount('designer'), utility: true },
    { label: 'Settings', path: '/personal-stylist/settings', icon: Settings, utility: true },
  ];

  const finishNavigation = () => onClose?.();

  return (
    <>
      {isOpen && <div className="zorevi-sidebar-backdrop" onClick={onClose} />}
      <aside className={`zorevi-sidebar zorevi-designer-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="zorevi-designer-sidebar__top">
          <div className="zorevi-designer-sidebar__brand-row">
            <NavLink to="/personal-stylist" className="zorevi-designer-sidebar__brand" onClick={finishNavigation}>
              <span className="zorevi-designer-sidebar__brand-icon"><img src="/images/zorevi-logo.png" alt="" /></span>
              <span className="zorevi-designer-sidebar__brand-name"><strong>Zorevi</strong><small>Personal Stylist</small></span>
              <span className="zorevi-designer-sidebar__brand-pill">STYLIST WORKSPACE</span>
            </NavLink>
            <button className="zorevi-designer-sidebar__close" onClick={onClose} aria-label="Close navigation"><X size={19} /></button>
          </div>

          <nav className="zorevi-designer-sidebar__nav" aria-label="Personal Stylist navigation">
            {navItems.map(({ label, path, icon: Icon, end, badge, utility }) => (
              <div className={utility ? 'zorevi-designer-sidebar__utility' : ''} key={label}>
                <NavLink to={path} end={end} onClick={finishNavigation} className={({ isActive }) => `zorevi-sidebar__item ${isActive ? 'active' : ''}`}>
                  <Icon size={17} />
                  <span>{label}</span>
                  {badge > 0 && <span className="zorevi-sidebar__badge">{badge}</span>}
                </NavLink>
              </div>
            ))}
          </nav>

          <div className="zorevi-designer-sidebar__logout-wrap">
            <button className="zorevi-sidebar__item zorevi-designer-sidebar__logout" onClick={() => { logout(); finishNavigation(); navigate('/'); }}>
              <LogOut size={17} /><span>Logout</span>
            </button>
          </div>
        </div>

        <div className="zorevi-designer-sidebar__bottom">
          <div className="zorevi-sidebar__promo zorevi-designer-sidebar__promo">
            <div className="zorevi-designer-sidebar__promo-icon"><Shirt size={16} /></div>
            <h3>Grow Your Workspace</h3>
            <p>Add services and reach more fashion clients.</p>
            <NavLink to="/personal-stylist/services" className="zorevi-sidebar__promo-btn" onClick={finishNavigation}>Add Service <ArrowRight size={13} /></NavLink>
            <img src="/images/shopping-bags.png" alt="Fashion shopping bags" />
          </div>
        </div>
      </aside>
    </>
  );
}
