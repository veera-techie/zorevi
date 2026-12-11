import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { useApp } from '../../context/AppContext';
import './PublicFooter.css';

export default function PublicFooter({ role }) {
  const { addToast } = useApp();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const isCustomer = role === 'customer';
  const stylistsLink = isCustomer ? '/customer/designers' : '/personal-stylists';
  const fashionHubsLink = isCustomer ? '/customer/fashion-hubs' : '/explore/fashion-hubs';
  const bookingsLink = isCustomer ? '/customer/bookings' : '/bookings';

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      addToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/public/newsletter', { email: trimmed });
      setSubscribed(true);
      setEmail('');
      addToast(
        data?.alreadySubscribed
          ? 'You are already subscribed to Zorevi updates.'
          : 'Welcome! You are subscribed to Zorevi styling updates & offers.',
        'success',
      );
    } catch (error) {
      addToast(error.message || 'Could not subscribe right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="zorevi-footer">
      <div className="zorevi-footer__glow" aria-hidden="true" />
      <div className="zorevi-footer__inner container">
        <div className="zorevi-footer__grid">
          <div className="zorevi-footer__brand-col">
            <Link to={isCustomer ? '/customer' : '/'} className="zorevi-footer__logo" aria-label="Zorevi Homepage">
              <span className="zorevi-footer__logo-pill">
                <img
                  src="/images/zorevi-logo.png"
                  alt="Zorevi – Your Personal Stylist"
                  className="zorevi-footer__logo-img"
                />
              </span>
            </Link>
            <p className="zorevi-footer__tagline">
              Your Personal Fashion Stylist. Your Shopping Experience.
            </p>
            <p className="zorevi-footer__desc">
<<<<<<< HEAD
              Discover personal stylists and fashion hubs, book styling sessions, and elevate your wardrobe for any occasion.
=======
              Connecting shoppers with verified personal fashion stylists across top malls, luxury ateliers, and partner brand stores.
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            </p>
            <div className="zorevi-footer__badge">
              <Sparkles size={14} /> Personal styling sessions starting at ₹499 / 2 hours
            </div>
          </div>

          <div className="zorevi-footer__col">
            <h4 className="zorevi-footer__title">Discover</h4>
            <ul className="zorevi-footer__links">
<<<<<<< HEAD
              <li><Link to={designersLink}>Explore Personal Stylists</Link></li>
              <li><Link to={fashionHubsLink}>Fashion Hubs</Link></li>
              <li><Link to="/categories">Fashion Categories</Link></li>
              <li><Link to={bookingsLink}>{isCustomer ? 'My Bookings' : 'How It Works'}</Link></li>
              <li><Link to="/for-designers">For Personal Stylists</Link></li>
=======
              <li><Link to={isCustomer ? '/customer' : '/'}>Home</Link></li>
              <li><Link to={stylistsLink}>Personal Stylists</Link></li>
              <li><Link to={fashionHubsLink}>Fashion Hubs</Link></li>
              <li><Link to={bookingsLink}>Bookings</Link></li>
              <li><Link to="/offers">Offers</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            </ul>
          </div>

          <div className="zorevi-footer__col">
            <h4 className="zorevi-footer__title">For Personal Stylists</h4>
            <ul className="zorevi-footer__links">
<<<<<<< HEAD
              <li><Link to="/designer/apply">Apply as Personal Stylist</Link></li>
              <li><Link to="/designer/login">Personal Stylist Portal</Link></li>
              <li><Link to="/designer/application-status">Check Application Status</Link></li>
=======
              <li><Link to="/for-personal-stylists">Join Zorevi</Link></li>
              <li><Link to="/designer/apply">Stylist Registration</Link></li>
              <li><Link to="/designer/login">Stylist Login</Link></li>
              <li><Link to="/designer/application-status">Application Status</Link></li>
              <li><Link to="/help">Stylist Support</Link></li>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            </ul>
          </div>

          <div className="zorevi-footer__col">
            <h4 className="zorevi-footer__title">For Partners</h4>
            <ul className="zorevi-footer__links">
              <li><Link to="/partners">Become a Partner</Link></li>
              <li><Link to="/partners#benefits">Partner Benefits</Link></li>
              <li><Link to="/partners#onboarding">Mall Onboarding</Link></li>
              <li><Link to="/partners#who-can-partner">Brand Onboarding</Link></li>
              <li><Link to="/contact">Partner Support</Link></li>
            </ul>
          </div>

          <div className="zorevi-footer__col">
            <h4 className="zorevi-footer__title">Company</h4>
            <ul className="zorevi-footer__links">
              <li><Link to="/about">About Zorevi</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/help">Help Center</Link></li>
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/terms">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div className="zorevi-footer__col zorevi-footer__connect-col">
            <h4 className="zorevi-footer__title">Stay Connected</h4>
            <p className="zorevi-footer__connect-copy">
              Get curated style edits, mall events, and exclusive styling offers.
            </p>
            <form className="zorevi-footer__newsletter" onSubmit={handleSubscribe}>
              <label htmlFor="footer-newsletter-email" className="sr-only">Email address</label>
              <input
                id="footer-newsletter-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
              <button type="submit" disabled={submitting} aria-label="Subscribe to newsletter">
                <ArrowRight size={16} />
              </button>
            </form>
            {subscribed && (
              <p className="zorevi-footer__subscribed">
                <CheckCircle2 size={14} /> Subscribed to Zorevi updates
              </p>
            )}
            <div className="zorevi-footer__socials" aria-label="Zorevi social channels">
              <a href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="Zorevi on Instagram">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="Zorevi on YouTube">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="5" width="20" height="14" rx="4" />
                  <polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="Zorevi on LinkedIn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="zorevi-footer__bottom">
          <p>© {new Date().getFullYear()} Zorevi Technologies Pvt Ltd. All rights reserved.</p>
          <div className="zorevi-footer__legal">
            <Link to="/privacy">Privacy Policy</Link>
            <span>•</span>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <span>•</span>
            <Link to="/cookies">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
