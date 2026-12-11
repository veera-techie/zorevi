import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCheck, ShieldCheck, Building2, Scissors,
  Grid, Calendar, CreditCard, RotateCcw, Percent, DollarSign,
  Star, HelpCircle, BarChart2, Settings, LogOut, Store,
  PackageCheck, Shield, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

export default function AdminSidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const marketplacePaths = ['/admin/customers', '/admin/designers', '/admin/verification', '/admin/bookings', '/admin/payments', '/admin/refunds', '/admin/payouts'];
  const catalogPaths = ['/admin/malls', '/admin/services', '/admin/categories', '/admin/commissions', '/admin/pricing'];
  const platformPaths = ['/admin/reviews', '/admin/support', '/admin/reports', '/admin/settings'];
  const [openSections, setOpenSections] = useState(() => ({
    Marketplace: marketplacePaths.some((path) => location.pathname.startsWith(path)),
    Catalog: catalogPaths.some((path) => location.pathname.startsWith(path)),
    Platform: platformPaths.some((path) => location.pathname.startsWith(path)),
  }));

  useEffect(() => {
    setOpenSections((current) => ({
      ...current,
      Marketplace: marketplacePaths.some((path) => location.pathname.startsWith(path)) || current.Marketplace,
      Catalog: catalogPaths.some((path) => location.pathname.startsWith(path)) || current.Catalog,
      Platform: platformPaths.some((path) => location.pathname.startsWith(path)) || current.Platform,
    }));
  }, [location.pathname]);

  const toggleSection = (label) => {
    setOpenSections((current) => ({ ...current, [label]: !current[label] }));
  };

  const navSections = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
      ],
    },
    {
      label: 'Marketplace',
      icon: Store,
      items: [
        { label: 'Manage Customers', path: '/admin/customers', icon: Users },
        { label: 'Manage Designers', path: '/admin/designers', icon: UserCheck },
        { label: 'Designer Verification', path: '/admin/verification', icon: ShieldCheck },
        { label: 'Manage Bookings', path: '/admin/bookings', icon: Calendar },
        { label: 'Manage Payments', path: '/admin/payments', icon: CreditCard },
        { label: 'Manage Refunds', path: '/admin/refunds', icon: RotateCcw },
        { label: 'Designer Payouts', path: '/admin/payouts', icon: CreditCard },
      ],
    },
    {
      label: 'Catalog',
      icon: PackageCheck,
      items: [
        { label: 'Manage Malls & Stores', path: '/admin/malls', icon: Building2 },
        { label: 'Manage Services', path: '/admin/services', icon: Scissors },
        { label: 'Manage Categories', path: '/admin/categories', icon: Grid },
        { label: 'Commission Management', path: '/admin/commissions', icon: Percent },
        { label: 'Pricing Configuration', path: '/admin/pricing', icon: DollarSign },
      ],
    },
    {
      label: 'Platform',
      icon: Shield,
      items: [
        { label: 'Reviews & Ratings', path: '/admin/reviews', icon: Star },
        { label: 'Complaints & Support', path: '/admin/support', icon: HelpCircle },
        { label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart2 },
        { label: 'Admin Settings', path: '/admin/settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && <div className="zorevi-sidebar-backdrop" onClick={onClose}></div>}
      <aside className={`zorevi-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="zorevi-sidebar__nav">
          {navSections.map((section) => (
            <div className="zorevi-sidebar__section" key={section.label}>
              {section.label === 'Overview' ? (
                <div className="zorevi-sidebar__section-label">Overview</div>
              ) : (
                <button
                  type="button"
                  className="zorevi-sidebar__section-toggle"
                  onClick={() => toggleSection(section.label)}
                  aria-expanded={Boolean(openSections[section.label])}
                >
                  <span className="zorevi-sidebar__section-title">
                    <section.icon size={15} />
                    {section.label}
                  </span>
                  <ChevronDown
                    size={15}
                    className={openSections[section.label] ? 'is-open' : ''}
                  />
                </button>
              )}
              {(section.label === 'Overview' || openSections[section.label]) &&
                section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.label}
                      to={item.path}
                      end={item.end}
                      className={({ isActive }) =>
                        `zorevi-sidebar__item ${isActive ? 'active' : ''}`
                      }
                      onClick={onClose}
                    >
                      <span className="zorevi-sidebar__item-icon"><Icon size={18} /></span>
                      <span>{item.label}</span>
                      {item.badge > 0 && (
                        <span className="zorevi-sidebar__badge">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
            </div>
          ))}

          <div className="zorevi-sidebar__divider"></div>

          <button
            className="zorevi-sidebar__item"
            onClick={() => {
              logout();
              if (onClose) onClose();
              navigate('/');
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

