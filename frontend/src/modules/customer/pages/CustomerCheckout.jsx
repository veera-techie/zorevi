import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CreditCard, Loader2 } from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import { useAuth } from '../../../context/AuthContext';

export default function CustomerCheckout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast, payAdvancePayment } = useApp();
  const { user } = useAuth();
  const bookingReference = searchParams.get('bookingReference') || '';
  const requestedStage = String(searchParams.get('stage') || 'ADVANCE').toUpperCase();
  const paymentStage = requestedStage === 'BALANCE' ? 'BALANCE' : 'ADVANCE';
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const popupRef = useRef(null);
  const attemptIdRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!bookingReference) {
      setError('Open checkout from a real booking so the server can calculate the amount due.');
      setLoading(false);
      return undefined;
    }
    apiClient.get(`/bookings/${encodeURIComponent(bookingReference)}`).then(({ data }) => {
      if (active) setBooking(data);
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Could not load this booking.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [bookingReference]);

  useEffect(() => {
    if (!booking || !bookingReference) return undefined;
    const portalOrigin = new URL(import.meta.env.VITE_PAYMENT_PORTAL_URL || 'http://localhost:8080').origin;
    const onMessage = async (event) => {
      if (event.origin !== portalOrigin || event.source !== popupRef.current || event.data?.bookingReference !== bookingReference) return;
      if (event.data.paymentAttemptId && event.data.paymentAttemptId !== attemptIdRef.current) return;
      if (event.data.type === 'payflow-ready') {
        event.source.postMessage({
          type: 'zorevi-checkout-init', bookingReference,
          customer: { fullName: user?.name || booking.customerName || '', email: user?.email || booking.customerEmail || '',
            mobileNumber: String(user?.phone || booking.customerPhone || '').replace(/\D/g, '').slice(-10) },
        }, portalOrigin);
      }
      if (event.data.type !== 'payflow-payment-result' || !attemptIdRef.current) return;
      const rawStatus = String(event.data.paymentStatus || '').toUpperCase();
      if (!['SUCCESS', 'SUCCEEDED', 'FAILED'].includes(rawStatus)) {
        setError('The payment provider has not returned a final result yet.');
        return;
      }
      const outcome = rawStatus === 'FAILED' ? 'FAILED' : 'SUCCESS';
      try {
        const data = await payAdvancePayment(bookingReference, attemptIdRef.current, outcome);
        if (!data) { setError('The payment result could not be verified by the server.'); return; }
        if (data.payment?.status === 'SUCCEEDED') navigate(`/customer/payment/success?bookingReference=${encodeURIComponent(bookingReference)}`);
        else if (outcome === 'FAILED') navigate('/customer/payment/failed');
        else setError('The payment provider result was not verified by the server.');
      } catch (requestError) { setError(requestError.message || 'The payment result could not be verified.'); }
    };
    window.addEventListener('message', onMessage);
    return () => { window.removeEventListener('message', onMessage); if (popupRef.current && !popupRef.current.closed) popupRef.current.close(); };
  }, [booking, bookingReference, navigate, user, payAdvancePayment]);

  const startPayment = async () => {
    if (!booking) return;
    setProcessing(true); setError('');
    const popup = window.open('about:blank', '_blank');
    if (!popup) { setError('Allow pop-ups to open the secure payment page.'); setProcessing(false); return; }
    try {
      const { data: attempt } = await apiClient.post(`/bookings/${encodeURIComponent(bookingReference)}/payments`, { stage: paymentStage, paymentMethod: 'PAYFLOW' });
      popupRef.current = popup;
      attemptIdRef.current = attempt.id;
      const url = new URL('/', import.meta.env.VITE_PAYMENT_PORTAL_URL || 'http://localhost:8080');
      url.searchParams.set('flow', 'booking'); url.searchParams.set('bookingReference', bookingReference);
      url.searchParams.set('paymentAttemptId', attempt.id); url.searchParams.set('amount', String(attempt.amount));
      url.searchParams.set('returnOrigin', window.location.origin);
      popup.location.href = url.toString();
      addToast(`Payment attempt created for ₹${attempt.amount}.`, 'info');
    } catch (requestError) {
      popup.close(); setError(requestError.message || 'Could not create a server payment attempt.');
    } finally { setProcessing(false); }
  };

  return <main style={{ maxWidth: 680, margin: '48px auto', padding: 24, background: '#fff', borderRadius: 20 }}>
    <h1>{paymentStage === 'BALANCE' ? 'Booking balance payment' : 'Booking advance payment'}</h1>
    {loading ? <p><Loader2 size={16} /> Loading booking…</p> : null}
    {error ? <p role="alert" style={{ color: '#b91c1c' }}>{error}</p> : null}
    {booking && <>
      <p>Booking <strong>{booking.bookingReference || bookingReference}</strong></p>
      <p>Status: {booking.status}</p>
      <p>{paymentStage === 'BALANCE' ? 'Balance due' : 'Advance due'}: <strong>₹{paymentStage === 'BALANCE' ? booking.remainingAmount : booking.advanceAmount}</strong></p>
      <button className="zorevi-btn zorevi-btn--primary" onClick={startPayment} disabled={processing || loading}>
        {processing ? 'Starting payment…' : 'Continue to secure payment'} <CreditCard size={16} /> <ArrowRight size={16} />
      </button>
    </>}
    <p style={{ marginTop: 20 }}><Link to="/customer/bookings">Return to bookings</Link></p>
  </main>;
}
