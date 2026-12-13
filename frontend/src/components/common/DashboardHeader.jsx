import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, MapPin, Heart, Bell, ChevronDown, LogOut, User, Settings, Menu, Home, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import apiClient from '../../services/apiClient';
import HeaderLocationSelector from './HeaderLocationSelector';
import { CITIES } from '../../constants';
import { DESIGNER_PROFILE_PHOTO_UPDATED_EVENT } from '../../utils/aarohiProfileImage';
import './DashboardHeader.css';

export default function DashboardHeader({ onToggleSidebar, profileDrawerOpen = false, role = 'customer' }) {
  const { user, logout } = useAuth();
  const { addToast, getUnreadCount, selectedCity, setSelectedCity } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [vacationMode, setVacationMode] = useState(false);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [designerProfileImage, setDesignerProfileImage] = useState(null);
  const cityRef = useRef(null);
  const userRef = useRef(null);
  const availabilitySavingRef = useRef(false);
  const profilePhotoUpdateVersion = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = getUnreadCount(role);
  const localAvatarFallback = role === 'admin'
      ? '/images/admin-priya.png'
      : '/images/customer-praveen.png';

  useEffect(() => {
    if (role !== 'designer') {
      setDesignerProfileImage(null);
      return undefined;
    }

    let active = true;
    const handleProfilePhotoUpdate = (event) => {
      profilePhotoUpdateVersion.current += 1;
      setDesignerProfileImage(event.detail?.profileImagePath || null);
    };
    window.addEventListener(DESIGNER_PROFILE_PHOTO_UPDATED_EVENT, handleProfilePhotoUpdate);
    const requestVersion = profilePhotoUpdateVersion.current;
    apiClient.get('/designer/profile')
      .then(({ data }) => {
        if (active && requestVersion === profilePhotoUpdateVersion.current) {
          setDesignerProfileImage(data.profileImagePath || null);
        }
      })
      .catch((error) => {
        if (active) addToast(error.message || 'Could not load your profile photo.', 'error');
      });
    return () => {
      active = false;
      window.removeEventListener(DESIGNER_PROFILE_PHOTO_UPDATED_EVENT, handleProfilePhotoUpdate);
    };
  }, [addToast, role, user?.id]);

  useEffect(() => {
    if (role !== 'designer') {
      setAvailabilityLoading(false);
      return undefined;
    }

    let active = true;
    apiClient.get('/designer/availability')
      .then(({ data }) => {
        if (active) setVacationMode(Boolean(data.vacationMode));
      })
      .catch((error) => {
        if (active) addToast(error.message || 'Could not load your availability status.', 'error');
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });
    return () => { active = false; };
  }, [addToast, role]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (cityRef.current && !cityRef.current.contains(e.target)) setShowCityDropdown(false);
      if (userRef.current && !userRef.current.contains(e.target)) setShowUserDropdown(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    if (role === 'customer') {
      const lower = query.toLowerCase();
      const isFashionHubSearch = [
        'mall', 'hub', 'boutique', 'store', 'shop', 'outlet',
        'ethnic', 'bridal', 'saree', 'footwear', 'fashion', 'zara',
        'h&m', 'sarath', 'inorbit', 'nexus', 'forum', 'manyavar',
        'fabindia', 'neeru', 'mugadha', 'aldo', 'steve madden',
        'lulu', 'gvk', 'shopping'
      ].some((k) => lower.includes(k));

      const isCurrentOnHubs = location.pathname.includes('mall') || location.pathname.includes('fashion-hub');

      if (isCurrentOnHubs || isFashionHubSearch) {
        navigate(`/customer/fashion-hubs?search=${encodeURIComponent(query)}`);
      } else {
        navigate(`/customer/designers?search=${encodeURIComponent(query)}`);
      }
    } else if (role === 'designer') {
      navigate(`/designer/bookings?search=${encodeURIComponent(query)}`);
    } else {
      navigate(`/admin/customers?search=${encodeURIComponent(query)}`);
    }
  };

  const handleAvailabilityToggle = async () => {
    if (availabilitySavingRef.current || availabilityLoading) return;
    const previousMode = vacationMode;
    const nextMode = !previousMode;
    availabilitySavingRef.current = true;
    setAvailabilitySaving(true);
    setVacationMode(nextMode);
    try {
      const { data } = await apiClient.put('/designer/availability/vacation', { enabled: nextMode });
      setVacationMode(Boolean(data.vacationMode));
    } catch (error) {
      setVacationMode(previousMode);
      addToast(error.message || 'Could not update your availability status.', 'error');
    } finally {
      availabilitySavingRef.current = false;
      setAvailabilitySaving(false);
    }
  };

  return (
    <header className={`zorevi-dash-header ${role === 'customer' ? 'zorevi-dash-header--customer' : ''} ${role === 'designer' ? 'zorevi-dash-header--designer' : ''}`}>
      <div className="zorevi-dash-header__left">
        {role !== 'customer' && (
          <button
            type="button"
            className="zorevi-dash-header__toggle-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <Menu size={22} />
          </button>
        )}

        <Link to={`/${role}`} className="zorevi-dash-header__brand" aria-label="Zorevi">
          <img
            src="/images/zorevi-logo.png"
            alt="Zorevi – Shopping | Happy | Stylish"
            className="zorevi-dash-header__logo-img"
          />
          {role !== 'customer' && (
            <span className={`zorevi-dash-header__role-badge zorevi-dash-header__role-badge--${role}`}>
              {role === 'designer' ? 'Stylish Studio' : 'Admin'}
            </span>
          )}
        </Link>

        {role === 'customer' && (
          <>
            <div className="zorevi-dash-header__divider" aria-hidden="true" />
            <Link
              to="/customer"
              className={`zorevi-dash-header__home-link ${location.pathname === '/customer' ? 'is-active' : ''}`}
            >
              <Home size={18} /> <span>Home</span>
            </Link>
            <Link
              to="/customer/bookings"
              className={`zorevi-dash-header__home-link zorevi-dash-header__bookings-link ${location.pathname.startsWith('/customer/bookings') ? 'is-active' : ''}`}
            >
              <Calendar size={18} /> <span>My Bookings</span>
            </Link>
            <div className="zorevi-dash-header__location-wrap">
              <HeaderLocationSelector />
            </div>
          </>
        )}
      </div>

      <div className="zorevi-dash-header__center">
        {role !== 'customer' && (
          <div className="zorevi-dash-header__city" ref={cityRef}>
            <button
              type="button"
              className="zorevi-dash-header__city-btn"
              onClick={() => setShowCityDropdown(!showCityDropdown)}
            >
              <MapPin size={15} className="zorevi-dash-header__pin" />
              <span>{selectedCity}</span>
              <ChevronDown size={13} />
            </button>
            {showCityDropdown && (
              <div className="zorevi-dash-header__city-dropdown">
                {CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`zorevi-dash-header__city-item ${city === selectedCity ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCity(city);
                      setShowCityDropdown(false);
                    }}
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <form className="zorevi-dash-header__search" onSubmit={handleSearch}>
          <Search size={17} className="zorevi-dash-header__search-icon" />
          <input
            id="zorevi-dashboard-search"
            name="search"
            type="text"
            aria-label={
              role === 'designer'
                ? 'Search bookings, services or customers'
                : role === 'admin'
                  ? 'Search customers, designers, bookings'
                  : 'Search personal stylists, malls, services or occasions'
            }
            placeholder={
              role === 'designer'
                ? 'Search bookings, services or customers...'
                : role === 'admin'
                  ? 'Search customers, designers, bookings...'
                  : 'Search designers, malls, services or occasions...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      <div className="zorevi-dash-header__right">
        {role === 'customer' && (
          <Link
            to="/customer/wishlist"
            className="zorevi-dash-header__icon-btn"
            title="Wishlist"
            aria-label="Wishlist"
          >
            <Heart size={20} />
          </Link>
        )}

        <Link
          to={`/${role}/notifications`}
          className="zorevi-dash-header__icon-btn zorevi-dash-header__notif-btn"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && <span className="zorevi-dash-header__badge">{unreadCount}</span>}
        </Link>

        {role === 'designer' && (
          <button
            type="button"
            className={`zorevi-dash-header__status-indicator ${vacationMode ? 'is-unavailable' : 'is-ready'}`}
            onClick={handleAvailabilityToggle}
            disabled={availabilityLoading || availabilitySaving}
            aria-pressed={!vacationMode}
            aria-label={`Availability: ${vacationMode ? 'Currently Unavailable' : 'Ready to Style'}. Click to switch status.`}
            title="Click to switch availability"
          >
            <span className="zorevi-dash-header__status-dot"></span>
            <span className="zorevi-dash-header__status-text">{vacationMode ? 'Currently Unavailable' : 'Ready to Style'}</span>
          </button>
        )}

        <div className="zorevi-dash-header__user" ref={userRef}>
          <button
            type="button"
            id={role === 'customer' ? 'customer-profile-trigger' : undefined}
            className="zorevi-dash-header__user-trigger"
            aria-label={role === 'customer' ? 'Open profile navigation' : 'Open account menu'}
            aria-haspopup={role === 'customer' ? 'dialog' : 'menu'}
            aria-expanded={role === 'customer' ? profileDrawerOpen : showUserDropdown}
            aria-controls={role === 'customer' ? 'customer-profile-drawer' : undefined}
            onClick={() => {
              if (role === 'customer') onToggleSidebar?.();
              else setShowUserDropdown(!showUserDropdown);
            }}
          >
            {(role === 'designer' ? designerProfileImage : user?.avatar || localAvatarFallback)
              ? <img
                src={role === 'designer' ? designerProfileImage : user?.avatar || localAvatarFallback}
                alt={user?.name || 'User'}
                className={`zorevi-dash-header__avatar ${role === 'designer' ? 'zorevi-dash-header__avatar--designer' : ''}`}
                onError={(e) => {
                  e.target.onerror = null;
                  if (role === 'designer') setDesignerProfileImage(null);
                  else e.target.src = localAvatarFallback;
                }}
              />
              : <span className={`zorevi-dash-header__avatar ${role === 'designer' ? 'zorevi-dash-header__avatar--designer' : ''}`} role="img" aria-label={`${user?.name || 'Designer'} has not added a profile photo`} style={{ display: 'grid', placeItems: 'center', background: '#F3F0FA', color: '#7043C5', fontWeight: 700 }}>
                {(user?.name || 'D').trim().charAt(0).toUpperCase()}
              </span>}
            <div className="zorevi-dash-header__user-label">
              <span className="zorevi-dash-header__user-name">
                {role === 'customer'
                  ? (user?.name ? `Hi, ${user.name.split(' ')[0]}` : 'Hi, Customer')
                  : user?.name || (role === 'designer' ? 'Aarohi Mehta' : 'Priya Sharma')}
              </span>
            </div>
            <ChevronDown size={14} className="zorevi-dash-header__user-chevron" />
          </button>

          {showUserDropdown && role !== 'customer' && (
            <div className="zorevi-dash-header__user-dropdown">
              <div className="zorevi-dash-header__user-meta">
                <strong>{user?.name || (role === 'designer' ? 'Aarohi Mehta' : role === 'admin' ? 'Priya Sharma' : 'Praveen Kumar')}</strong>
                <small>{user?.email || (role === 'designer' ? 'aarohi@zorevi.in' : role === 'admin' ? 'admin@zorevi.in' : 'praveen.kumar@email.com')}</small>
              </div>
              <Link
                to={`/${role}/profile`}
                className="zorevi-dash-header__dropdown-link"
                onClick={() => setShowUserDropdown(false)}
              >
                <User size={16} /> My Profile
              </Link>
              <Link
                to={`/${role}/settings`}
                className="zorevi-dash-header__dropdown-link"
                onClick={() => setShowUserDropdown(false)}
              >
                <Settings size={16} /> Settings
              </Link>
              <button
                className="zorevi-dash-header__dropdown-link zorevi-dash-header__dropdown-link--danger"
                onClick={() => {
                  logout();
                  setShowUserDropdown(false);
                  navigate('/');
                }}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

