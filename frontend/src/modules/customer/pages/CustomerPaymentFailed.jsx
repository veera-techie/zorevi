import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, RotateCcw, HelpCircle } from 'lucide-react';

export default function CustomerPaymentFailed() {
  const [searchParams] = useSearchParams();
  const bookingReference = searchParams.get('bookingReference') || '';
  const stage = searchParams.get('stage') || 'ADVANCE';
  const retryUrl = bookingReference
    ? `/customer/checkout?bookingReference=${encodeURIComponent(bookingReference)}&stage=${encodeURIComponent(stage)}`
    : '/customer/bookings';

  return (
    <div style={{ maxWidth: '560px', margin: '40px auto 60px', padding: '0 20px' }}>
      <div style={{ background: '#FFFFFF', borderRadius: '28px', border: '1px solid #FEE2E2', padding: '40px', boxShadow: '0 10px 30px rgba(239, 68, 68, 0.08)', textAlign: 'center' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#FEF2F2', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <AlertCircle size={40} />
        </div>

        <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED
        </span>

        <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '6px 0 10px' }}>
          Simulated Payment Did Not Complete
        </h1>

        <p style={{ fontSize: '0.9rem', color: '#6B7280', lineHeight: '1.5', marginBottom: '24px' }}>
          No demo payment was confirmed and the 10-minute cancellation grace period did not start. You can safely retry demo checkout or review your booking status.
        </p>

        <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '16px', padding: '16px', textAlign: 'left', marginBottom: '28px', fontSize: '0.82rem', color: '#4B5563', lineHeight: '1.5' }}>
          <strong style={{ color: '#1E1B4B', display: 'block', marginBottom: '6px' }}>Next Steps:</strong>
          <ul style={{ paddingLeft: '18px', margin: 0 }}>
            <li>Retry the demo payment flow with a valid simulated method</li>
            <li>Ensure pop-ups are allowed for the demo portal window</li>
            <li>No funds were debited in demo mode</li>
          </ul>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link to={retryUrl} className="zorevi-btn zorevi-btn--primary zorevi-btn--full zorevi-btn--lg">
            <RotateCcw size={16} /> {bookingReference ? 'Retry Demo Checkout' : 'Go to My Bookings'}
          </Link>

          <Link to="/customer/support" className="zorevi-btn zorevi-btn--outline zorevi-btn--full">
            <HelpCircle size={16} /> Contact Support
          </Link>

          <Link to="/customer" className="zorevi-btn zorevi-btn--ghost zorevi-btn--full">
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
