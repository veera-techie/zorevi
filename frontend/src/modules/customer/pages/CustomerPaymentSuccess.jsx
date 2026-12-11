import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import apiClient from '../../../services/apiClient';

export default function CustomerPaymentSuccess() {
  const [params] = useSearchParams();
  const reference = params.get('bookingReference') || '';
  const [booking, setBooking] = useState(null);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!reference) { setError('No booking reference was supplied.'); return undefined; }
    Promise.all([
      apiClient.get(`/bookings/${encodeURIComponent(reference)}`),
      apiClient.get(`/bookings/${encodeURIComponent(reference)}/payments`),
    ]).then(([bookingResult, paymentResult]) => {
      if (!active) return;
      setBooking(bookingResult.data);
      setVerified((paymentResult.data || []).some((payment) => payment.status === 'SUCCEEDED'));
    }).catch((requestError) => { if (active) setError(requestError.message || 'Could not verify payment status.'); });
    return () => { active = false; };
  }, [reference]);

  return <main style={{ maxWidth: 600, margin: '40px auto 60px', padding: 20 }}>
    <section style={{ background: '#fff', borderRadius: 24, padding: 40, textAlign: 'center' }}>
      <CheckCircle2 size={44} color={verified ? '#10B981' : '#9CA3AF'} />
      <h1>{verified ? 'Payment confirmed' : 'Payment not confirmed yet'}</h1>
      {error && <p role="alert">{error}</p>}
      {booking && <p>Booking <strong>{booking.bookingReference || reference}</strong> · {booking.status}</p>}
      {!verified && !error && <p>The app will show confirmation after the backend verifies a successful payment.</p>}
      {verified && <p>Your payment was recorded by the backend. Keep this booking reference for support.</p>}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24 }}>
        {reference && <Link to={`/customer/bookings/${encodeURIComponent(reference)}/messages`} className="zorevi-btn zorevi-btn--primary"><MessageSquare size={16} /> Booking chat</Link>}
        {reference && <Link to={`/customer/bookings/${encodeURIComponent(reference)}`} className="zorevi-btn zorevi-btn--outline">View booking</Link>}
        <Link to="/customer/bookings" className="zorevi-btn zorevi-btn--ghost">All bookings</Link>
      </div>
    </section>
  </main>;
}
