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
  const sessionTotal = Number(booking?.designerFee || booking?.amount || 0);
  const advancePaid = Number(booking?.paidAdvanceAmount || 0);
  const balancePaid = Number(booking?.paidBalanceAmount || 0);
  const paymentAmount = paymentStage === 'BALANCE' ? balanceDue : Number(booking?.advanceAmount || 0);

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
        else if (outcome === 'FAILED') navigate(`/customer/payment/failed?bookingReference=${encodeURIComponent(bookingReference)}&stage=${encodeURIComponent(paymentStage)}`);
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
      const idempotencyKey = `pay-${bookingReference}-${paymentStage}-${Date.now()}`;
      const { data: attempt } = await apiClient.post(
        `/bookings/${encodeURIComponent(bookingReference)}/payments`,
        { stage: paymentStage, paymentMethod: 'PAYFLOW', idempotencyKey },
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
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

  return <main style={{ maxWidth: 760, margin: '48px auto', padding: 28, background: '#fff', border: '1px solid #EDE9FE', borderRadius: 24, boxShadow: '0 12px 36px rgba(76, 29, 149, 0.08)' }}>
    <header style={{ marginBottom: 24 }}>
      <p style={{ margin: '0 0 8px', color: '#7C3AED', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Zorevi · Demo Checkout</p>
      <div
        role="note"
        style={{
          margin: '8px 0 12px',
          padding: '10px 14px',
          borderRadius: 12,
          background: '#FEF3C7',
          border: '1px solid #F59E0B',
          color: '#92400E',
          fontSize: '0.8rem',
          fontWeight: 800,
          letterSpacing: '0.03em',
        }}
      >
        DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED
      </div>
      <h1 style={{ margin: '0 0 8px', color: '#1E1B4B', fontSize: '1.8rem' }}>
        {paymentStage === 'BALANCE' ? 'Pay your remaining balance' : 'Pay your booking advance'}
      </h1>
      <p style={{ margin: 0, color: '#6B7280' }}>
        {booking ? `Styling session with ${booking.designerName || 'your personal stylist'}` : 'Review your booking payment.'}
      </p>
    </header>
    {loading ? <p role="status"><Loader2 size={16} /> Loading booking…</p> : null}
    {error ? <p role="alert" style={{ color: '#b91c1c' }}>{error}</p> : null}
    {booking && (
      <>
        <section style={{ padding: 22, marginBottom: 20, borderRadius: 18, background: '#FAF7FF', border: '1px solid #E9DDF8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <span style={{ display: 'block', marginBottom: 5, color: '#6B7280', fontSize: '0.78rem' }}>Booking #{booking.bookingReference || bookingReference}</span>
              <strong style={{ color: '#1E1B4B' }}>{booking.service || booking.occasion || 'Personal styling session'}</strong>
            </div>
            <span style={{ padding: '5px 10px', borderRadius: 999, background: '#fff', color: '#5B21B6', fontSize: '0.78rem', fontWeight: 700 }}>{booking.status}</span>
          </div>
          <div style={{ height: 1, margin: '18px 0', background: '#E9DDF8' }} />
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#5B5568' }}>
              <span>Styling session service fee (100%)</span><strong>₹{sessionTotal.toLocaleString('en-IN')}</strong>
            </div>
            {booking.shoppingBudget && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#6B7280', fontSize: '0.84rem' }}>
                <span>Personal shopping budget (spent directly in stores, not charged here)</span>
                <strong>{booking.shoppingBudget}</strong>
              </div>
            )}
            {paymentStage === 'BALANCE' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#5B5568' }}>
                  <span>Advance paid</span><strong>− ₹{advancePaid.toLocaleString('en-IN')}</strong>
                </div>
                {balancePaid > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: '#5B5568' }}>
                    <span>Balance already paid</span><strong>− ₹{balancePaid.toLocaleString('en-IN')}</strong>
                  </div>
                )}
              </>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginTop: 18, paddingTop: 16, borderTop: '1px solid #E9DDF8' }}>
            <strong style={{ color: '#1E1B4B' }}>{paymentStage === 'BALANCE' ? 'Remaining balance due' : 'Advance due'}</strong>
            <strong style={{ color: '#6D28D9', fontSize: '1.55rem' }}>₹{paymentAmount.toLocaleString('en-IN')}</strong>
          </div>
        </section>
        {paymentStage === 'ADVANCE' && (
          <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: '#5B5568', lineHeight: 1.5 }}>
            Your payment is not yet confirmed. The 10-minute full-refund cancellation grace period will begin immediately after advance payment verification (applies to all bookings, including appointments within 24 hours).
          </p>
        )}
        <button
          type="button"
          className="zorevi-btn zorevi-btn--primary"
          style={{ width: '100%', justifyContent: 'center', minHeight: 50 }}
          onClick={startPayment}
          disabled={processing || loading || paymentAmount <= 0}
        >
          {processing ? 'Starting demo payment…' : `Pay Demo ₹${paymentAmount.toLocaleString('en-IN')}`}
          <CreditCard size={16} /> <ArrowRight size={16} />
        </button>
        {paymentAmount <= 0 && !loading && <p role="status" style={{ color: '#047857', marginBottom: 0 }}>There is no outstanding amount for this booking.</p>}
      </>
    )}
    <p style={{ margin: '22px 0 0' }}><Link to="/customer/bookings">Return to bookings</Link></p>
  </main>;
}
