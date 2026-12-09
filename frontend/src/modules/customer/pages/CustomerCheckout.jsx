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
  const { user, refreshUser } = useAuth();
  const bookingReference = searchParams.get('bookingReference') || '';
  const requestedStage = String(searchParams.get('stage') || 'ADVANCE').toUpperCase();
  const paymentStage = requestedStage === 'BALANCE' ? 'BALANCE' : 'ADVANCE';
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const popupRef = useRef(null);
  const attemptIdRef = useRef(null);
  const paymentConfirmedRef = useRef(false);
  const balanceDue = booking
    ? Math.max(0, Number(booking.remainingAmount || booking.balanceAmount || 0) - Number(booking.paidBalanceAmount || 0))
    : 0;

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
        if (outcome === 'SUCCESS' && !event.data.receipt?.receiptNumber) {
          setError('The payment succeeded, but its receipt was not generated.');
          return;
        }
        const data = await payAdvancePayment(bookingReference, attemptIdRef.current, outcome);
        if (!data) { setError('The payment result could not be verified by the server.'); return; }
        if (data.payment?.status === 'SUCCEEDED') {
          paymentConfirmedRef.current = true;
          addToast(`Payment confirmed. Receipt ${event.data.receipt.receiptNumber}.`, 'success');
          navigate('/customer/bookings', {
            replace: true,
            state: {
              paymentBookingReference: bookingReference,
              paymentReceipt: event.data.receipt,
              paymentStage,
            },
          });
        }
        else if (outcome === 'FAILED') navigate('/customer/payment/failed');
        else setError('The payment provider result was not verified by the server.');
      } catch (requestError) { setError(requestError.message || 'The payment result could not be verified.'); }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (!paymentConfirmedRef.current && popupRef.current && !popupRef.current.closed) popupRef.current.close();
    };
  }, [booking, bookingReference, navigate, user, payAdvancePayment]);

  const startPayment = async () => {
    if (!booking) return;
    setProcessing(true); setError('');
    const popup = window.open('about:blank', '_blank');
    if (!popup) { setError('Allow pop-ups to open the secure payment page.'); setProcessing(false); return; }
    try {
      const sessionUser = await refreshUser();
      const roles = sessionUser?.roles || (sessionUser?.role ? [sessionUser.role] : []);
      if (!roles.includes('customer')) {
        throw new Error('Your current sign-in is not a customer account. Sign in with a customer account to make booking payments.');
      }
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
      <p>{paymentStage === 'BALANCE' ? 'Balance due' : 'Advance due'}: <strong>₹{paymentStage === 'BALANCE' ? balanceDue : booking.advanceAmount}</strong></p>
      <button className="zorevi-btn zorevi-btn--primary" onClick={startPayment} disabled={processing || loading}>
        {processing ? 'Starting payment…' : 'Continue to secure payment'} <CreditCard size={16} /> <ArrowRight size={16} />
      </button>
    </>}
    <p style={{ marginTop: 20 }}><Link to="/customer/bookings">Return to bookings</Link></p>
  </main>;
}
