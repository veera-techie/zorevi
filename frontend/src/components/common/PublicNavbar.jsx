import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
<<<<<<< HEAD
import { Heart, Bell, ShoppingBag, Menu, X, ChevronDown, LogOut, User, Settings, Calendar } from 'lucide-react';
=======
import {
  Heart, Bell, Menu, X, ChevronDown, LogOut, User, Settings, Calendar, Sparkles, Tag, Info,
} from 'lucide-react';
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import HeaderLocationSelector from './HeaderLocationSelector';
import { AAROHI_PROFILE_IMAGE } from '../../utils/aarohiProfileImage';
import './Navbar.css';

export default function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { getUnreadCount, wishlist, addToast } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
<<<<<<< HEAD
  const [showCityDropdown, setShowCityDropdown] = useState(false);
=======
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifPreview, setShowNotifPreview] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const userRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowUserDropdown(false);
    setShowNotifPreview(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (userRef.current && !userRef.current.contains(e.target)) setShowUserDropdown(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifPreview(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

<<<<<<< HEAD
  const unreadCount = isAuthenticated ? getUnreadCount(user?.role) : 0;
=======
  const role = user?.role || 'customer';
  const unreadCount = isAuthenticated ? getUnreadCount(role) : 0;
  const wishlistCount = isAuthenticated && role === 'customer' ? (wishlist?.length || 0) : 0;

  const isStylistsActive = location.pathname.startsWith('/personal-stylists')
    || location.pathname.startsWith('/explore/designers')
    || location.pathname.startsWith('/designers');
  const isHubsActive = location.pathname.startsWith('/explore/fashion-hubs')
    || location.pathname.startsWith('/fashion-hubs')
    || location.pathname.startsWith('/malls');

  const handleWishlistClick = () => {
    if (isAuthenticated) {
      navigate(role === 'customer' ? '/customer/wishlist' : `/${role}`);
      return;
    }
    addToast('Sign in as a customer to save and view your personal stylist wishlist.', 'info');
    navigate('/customer/login?returnTo=%2Fcustomer%2Fwishlist');
  };

  const handleNotifClick = () => {
    if (isAuthenticated) {
      navigate(`/${role}/notifications`);
      return;
    }
    setShowNotifPreview((prev) => !prev);
  };
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

  return (
    <header className={`navbar ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo" aria-label="Zorevi Homepage">
          <img
            src="/images/zorevi-logo.png"
            alt="Zorevi – Your Personal Stylist"
            className="navbar__logo-img"
          />
        </Link>

<<<<<<< HEAD
        <div className="navbar__center">
          <HeaderLocationSelector />
        </div>

        <div className="navbar__right">
          <nav className="navbar__public-links" aria-label="Main navigation">
            <Link
              to="/explore/designers"
              className={location.pathname.startsWith('/explore/designers') ? 'active' : ''}
            >
              Explore Personal Stylists
            </Link>
            <Link
              to="/explore/fashion-hubs"
              className={location.pathname.startsWith('/explore/fashion-hubs') ? 'active' : ''}
            >
              Fashion Hubs
            </Link>
          </nav>
=======
        <nav className="navbar__public-links" aria-label="Main navigation">
          <Link to="/" className={location.pathname === '/' ? 'active' : ''}>
            Home
          </Link>
          <Link to="/personal-stylists" className={isStylistsActive ? 'active' : ''}>
            Personal Stylists
          </Link>
          <Link to="/explore/fashion-hubs" className={isHubsActive ? 'active' : ''}>
            Fashion Hubs
          </Link>
          <Link to="/offers" className={location.pathname.startsWith('/offers') ? 'active' : ''}>
            Offers
          </Link>
          <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>
            About
          </Link>
        </nav>

        <div className="navbar__right">
          <HeaderLocationSelector />
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

          <div className="navbar__actions">
            <button
              type="button"
              onClick={handleWishlistClick}
              className="navbar__action-btn"
              title="Wishlist"
              aria-label="Wishlist"
            >
              <Heart size={19} />
              {wishlistCount > 0 && <span className="navbar__badge navbar__badge--purple">{wishlistCount}</span>}
            </button>

            <div className="navbar__notif-wrap" ref={notifRef}>
              <button
                type="button"
                onClick={handleNotifClick}
                className="navbar__action-btn navbar__notif-btn"
                title="Notifications"
                aria-label="Notifications"
                aria-expanded={showNotifPreview}
              >
                <Bell size={19} />
                {unreadCount > 0 && <span className="navbar__badge">{unreadCount}</span>}
              </button>

              {!isAuthenticated && showNotifPreview && (
                <div className="navbar__notif-popover" role="dialog" aria-label="Notifications preview">
                  <div className="navbar__notif-popover-head">
                    <strong>Notifications</strong>
                    <Sparkles size={14} color="#7C3AED" />
                  </div>
                  <p>Sign in to view booking updates, stylist confirmations, and exclusive offer alerts.</p>
                  <Link to="/customer/login" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm" style={{ width: '100%' }}>
                    Sign in to view alerts
                  </Link>
                </div>
<<<<<<< HEAD
              </>
            ) : (
              <div className="navbar__auth-btns">
                <Link to="/for-designers" className="navbar__btn-designer">
                  For Personal Stylists
                </Link>
                <Link to="/customer/login" className="navbar__login-btn">
                  Login
                </Link>
=======
              )}
            </div>

            <Link
              to="/for-personal-stylists"
              className={`navbar__btn-designer ${location.pathname === '/for-personal-stylists' || location.pathname === '/for-designers' ? 'is-active' : ''}`}
            >
              For Personal Stylists
            </Link>

            {isAuthenticated ? (
              <div className="navbar__user-menu" ref={userRef}>
                <button
                  type="button"
                  className="navbar__user-btn"
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  aria-expanded={showUserDropdown}
                >
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="navbar__avatar"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = role === 'designer' ? AAROHI_PROFILE_IMAGE : '/images/customer-praveen.png';
                    }}
                  />
                  <span className="navbar__username">Hi, {user.name?.split(' ')[0]}</span>
                  <ChevronDown size={14} />
                </button>
                {showUserDropdown && (
                  <div className="navbar__user-dropdown">
                    <div className="navbar__user-info">
                      <strong>{user.name}</strong>
                      <span>{user.email}</span>
                    </div>
                    <Link to={`/${role}`} className="navbar__dropdown-item" onClick={() => setShowUserDropdown(false)}>
                      <Sparkles size={16} /> Dashboard
                    </Link>
                    {role === 'customer' && (
                      <Link to="/customer/bookings" className="navbar__dropdown-item" onClick={() => setShowUserDropdown(false)}>
                        <Calendar size={16} /> My Bookings
                      </Link>
                    )}
                    <Link to={`/${role}/profile`} className="navbar__dropdown-item" onClick={() => setShowUserDropdown(false)}>
                      <User size={16} /> My Profile
                    </Link>
                    <Link to={`/${role}/settings`} className="navbar__dropdown-item" onClick={() => setShowUserDropdown(false)}>
                      <Settings size={16} /> Settings
                    </Link>
                    <button
                      type="button"
                      className="navbar__dropdown-item navbar__logout"
                      onClick={() => { logout(); setShowUserDropdown(false); navigate('/'); }}
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
              </div>
            ) : (
              <Link to="/customer/login" className="navbar__login-btn">
                Login / Sign Up
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          className="navbar__hamburger"
          aria-expanded={mobileMenuOpen}
          aria-controls={mobileMenuOpen ? 'navbar-mobile-menu' : undefined}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="navbar__mobile-menu" id="navbar-mobile-menu">
<<<<<<< HEAD
          <div style={{ marginBottom: '14px' }}>
=======
          <div className="navbar__mobile-loc">
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            <HeaderLocationSelector isMobile={true} />
          </div>
          <nav className="navbar__mobile-nav" aria-label="Mobile navigation">
            <Link to="/">Home</Link>
<<<<<<< HEAD
            <Link to="/explore/designers">Explore Personal Stylists</Link>
            <Link to="/explore/fashion-hubs">Fashion Hubs</Link>
            {isAuthenticated && user?.role === 'customer' && (
              <Link to="/customer/bookings">My Bookings</Link>
            )}
            <Link to="/categories">Fashion Categories</Link>
            <Link to="/for-designers">For Personal Stylists</Link>
            <Link to="/help">Help & Support</Link>
=======
            <Link to="/personal-stylists">Personal Stylists</Link>
            <Link to="/explore/fashion-hubs">Fashion Hubs</Link>
            <Link to="/offers"><Tag size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />Offers</Link>
            <Link to="/about"><Info size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />About</Link>
            <Link to="/for-personal-stylists" className="is-highlight">For Personal Stylists</Link>
            <Link to="/partners">Become a Partner</Link>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          </nav>
          <div className="navbar__mobile-auth">
            {isAuthenticated ? (
              <div className="navbar__mobile-user-actions">
                <Link to={`/${role}`} className="navbar__login-btn navbar__login-btn--mobile">
                  Open My Dashboard
                </Link>
                <button
                  type="button"
                  className="zorevi-btn zorevi-btn--outline"
                  style={{ width: '100%' }}
                  onClick={() => { logout(); setMobileMenuOpen(false); navigate('/'); }}
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="navbar__mobile-user-actions">
                <Link to="/customer/login" className="navbar__login-btn navbar__login-btn--mobile">
                  Login / Sign Up
                </Link>
                <Link to="/customer/register" className="zorevi-btn zorevi-btn--outline" style={{ width: '100%' }}>
                  Create Free Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
