import { Navigate, Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

export default function BookingsEntryPage() {
  const { user, isAuthenticated, isLoading } = useAuth();

  usePageMeta({
    title: 'Bookings & Styling Sessions',
    description: 'Manage your Zorevi personal styling appointments, mall meeting locations, and session payments.',
  });

  if (!isLoading && isAuthenticated) {
    const role = user?.role || 'customer';
    const dest = role === 'designer' ? '/personal-stylist/bookings' : role === 'admin' ? '/admin/bookings' : '/customer/bookings';
    return <Navigate to={dest} replace />;
  }

  return (
    <main className="discovery-page public-info-page">
      <header className="public-info-hero">
        <p className="discovery-eyebrow"><Calendar size={13} /> YOUR STYLING APPOINTMENTS</p>
        <h1>Manage Your Personal Styling Bookings</h1>
        <p>
          Sign in to view upcoming appointments, confirm mall meeting points, chat with your personal stylist, and complete advance or balance payments.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '20px' }}>
          <Link to="/customer/login?returnTo=%2Fcustomer%2Fbookings" className="zorevi-btn zorevi-btn--primary">
            Sign In to View My Bookings <ArrowRight size={15} />
          </Link>
          <Link to="/personal-stylists" className="zorevi-btn zorevi-btn--outline">
            Find Your Personal Stylist
          </Link>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginTop: '26px' }}>
        <article className="public-detail-panel">
          <Sparkles size={20} color="#7c3aed" style={{ marginBottom: 10 }} />
          <h2>1. Request a Session</h2>
          <p>Choose your personal stylist, occasion, preferred date, time slot, and mall or brand store location.</p>
        </article>
        <article className="public-detail-panel">
          <CheckCircle2 size={20} color="#7c3aed" style={{ marginBottom: 10 }} />
          <h2>2. Stylist Confirmation</h2>
          <p>Your stylist confirms availability or proposes an alternative time slot directly in your booking timeline.</p>
        </article>
        <article className="public-detail-panel">
          <ShieldCheck size={20} color="#7c3aed" style={{ marginBottom: 10 }} />
          <h2>3. Meet &amp; Shop</h2>
          <p>Complete the 30% advance payment to lock your session and meet your stylist at the designated destination spot.</p>
        </article>
      </div>
    </main>
  );
}
