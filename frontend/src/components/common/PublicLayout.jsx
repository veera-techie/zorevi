import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';
import ToastContainer from './ToastContainer';
import './animations.css';

const COOKIE_CONSENT_KEY = 'zorevi_cookie_consent_v1';

export default function PublicLayout() {
  const location = useLocation();
  const [showCookieBanner, setShowCookieBanner] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) setShowCookieBanner(true);
    } catch {
      // ignore storage failure
    }
  }, []);

  const handleCookieChoice = (choice) => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {
      // ignore
    }
    setShowCookieBanner(false);
  };

  return (
    <div className="zorevi-layout">
      <PublicNavbar />
      <div key={location.pathname} className="z-page-enter" style={{ flex: 1 }}>
        <Outlet />
      </div>
      <PublicFooter />
      {showCookieBanner && (
        <aside
          role="dialog"
          aria-label="Cookie consent"
          style={{
            position: 'fixed',
            bottom: '16px',
            left: '16px',
            right: '16px',
            maxWidth: '520px',
            margin: '0 auto',
            background: '#ffffff',
            border: '1px solid #ddd6fe',
            borderRadius: '16px',
            padding: '14px 18px',
            boxShadow: '0 16px 40px rgba(30, 27, 75, 0.16)',
            zIndex: 450,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#4b5563', flex: '1 1 240px', lineHeight: 1.45 }}>
            Zorevi uses essential cookies to keep your session, location, and preferences secure.{' '}
            <Link to="/cookies" style={{ color: '#7c3aed', fontWeight: 600 }}>Cookie Policy</Link>.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={() => handleCookieChoice('essential')}>
              Essential Only
            </button>
            <button type="button" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm" onClick={() => handleCookieChoice('accepted')}>
              Accept
            </button>
          </div>
        </aside>
      )}
      <ToastContainer />
    </div>
  );
}
