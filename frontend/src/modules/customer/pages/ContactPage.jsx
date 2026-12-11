import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Mail, MapPin, MessageSquare, Sparkles } from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

export default function ContactPage() {
  usePageMeta({
    title: 'Contact Us',
    description: 'Reach out to Zorevi for customer bookings, personal stylist onboarding, or shopping mall and brand partnerships.',
  });

  return (
    <main className="discovery-page public-info-page">
      <header className="public-info-hero">
        <p className="discovery-eyebrow"><Sparkles size={13} /> CONTACT ZOREVI</p>
        <h1>We&rsquo;re here to help you shop &amp; style smarter.</h1>
        <p>Reach the right Zorevi team for booking assistance, stylist onboarding, or retail partnership inquiries.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px', marginTop: '28px' }}>
        <article className="public-detail-panel">
          <span className="public-info-card__icon" style={{ marginBottom: 12 }}><MessageSquare size={20} /></span>
          <h2>Customer &amp; Booking Support</h2>
          <p>Need help with a styling session, meeting point, or payment receipt? Visit our Help Center or open a support ticket from your account.</p>
          <div style={{ marginTop: 14 }}>
            <Link to="/help" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Visit Help Center <ArrowRight size={14} /></Link>
          </div>
        </article>

        <article className="public-detail-panel">
          <span className="public-info-card__icon" style={{ marginBottom: 12 }}><Building2 size={20} /></span>
          <h2>Mall &amp; Brand Partnerships</h2>
          <p>Want to promote your shopping mall, brand store, or exclusive offers on Zorevi? Submit a partnership request directly.</p>
          <div style={{ marginTop: 14 }}>
            <Link to="/partners" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Go to Partners <ArrowRight size={14} /></Link>
          </div>
        </article>

        <article className="public-detail-panel">
          <span className="public-info-card__icon" style={{ marginBottom: 12 }}><Mail size={20} /></span>
          <h2>Direct Channels</h2>
          <p><strong>Support:</strong> support@zorevi.in</p>
          <p style={{ marginTop: 6 }}><strong>Partnerships:</strong> partners@zorevi.in</p>
          <p style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={14} color="#7c3aed" /> Hyderabad, Telangana, India
          </p>
        </article>
      </div>
    </main>
  );
}
