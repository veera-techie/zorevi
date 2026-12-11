import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Heart, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

const PILLARS = [
  {
    icon: UserCheck,
    title: 'Verified Personal Stylists',
    text: 'Every personal fashion stylist on Zorevi undergoes credential and portfolio verification before joining the marketplace.',
  },
  {
    icon: Building2,
    title: 'Curated Shopping Destinations',
    text: 'Discover premier shopping malls, flagship brand stores, and designer ateliers with designated stylist meeting points.',
  },
  {
    icon: Heart,
    title: 'Built for Every Occasion & Budget',
    text: 'Whether you are shopping for a wedding, festive celebration, work wardrobe, or weekend refresh, your stylist adapts to you.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Pricing & Booking',
    text: 'Clear session durations, upfront 30% advance booking flow, live availability schedules, and verified customer reviews.',
  },
];

export default function AboutPage() {
  usePageMeta({
    title: 'About Zorevi — Personal Fashion Styling Marketplace',
    description: 'Learn how Zorevi connects customers with verified personal fashion stylists and top shopping destinations across India.',
  });

  return (
    <main className="discovery-page public-info-page">
      <header className="public-info-hero">
        <p className="discovery-eyebrow"><Sparkles size={13} /> ABOUT ZOREVI</p>
        <h1>Your Personal Stylist. Your Shopping Experience.</h1>
        <p>
          Zorevi connects shoppers with verified personal fashion stylists and helps them discover top malls, brand stores, exclusive offers, and effortless personalized shopping.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px', marginTop: '28px' }}>
        {PILLARS.map(({ icon: Icon, title, text }) => (
          <article className="public-detail-panel" key={title}>
            <span className="public-info-card__icon" style={{ marginBottom: 12 }}><Icon size={20} /></span>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>

      <section className="public-detail-panel" style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '18px' }}>
        <div>
          <p className="discovery-eyebrow">THREE CONNECTED ECOSYSTEMS</p>
          <h2 style={{ marginTop: 4 }}>Customers, Personal Stylists &amp; Retail Partners</h2>
          <p style={{ maxWidth: '640px' }}>
            Shoppers find trusted styling help, personal stylists grow their independent practice, and malls or fashion brands welcome high-intent visitors with exclusive privileges.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/personal-stylists" className="zorevi-btn zorevi-btn--primary">
            Find Your Personal Stylist <ArrowRight size={15} />
          </Link>
          <Link to="/for-personal-stylists" className="zorevi-btn zorevi-btn--outline">
            For Personal Stylists
          </Link>
          <Link to="/partners" className="zorevi-btn zorevi-btn--outline">
            Become a Partner
          </Link>
        </div>
      </section>
    </main>
  );
}
