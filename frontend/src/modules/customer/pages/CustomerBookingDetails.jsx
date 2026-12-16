import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  AlertTriangle, Calendar, Clock, MapPin, CheckCircle2, MessageSquare,
  FileText, ChevronLeft, CreditCard, Sparkles, RefreshCw, ShieldAlert,
  Timer, UserCheck, Users, Ban
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import GlobalProfileImage from '../../../components/common/GlobalProfileImage';
import { resolveStylistImage } from '../../../utils/stylistImage';
import Modal from '../../../components/common/Modal';
import BookingModal from '../../../components/cards/BookingModal';
import { useApp } from '../../../context/AppContext';
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatCurrency,
  formatCountdownSeconds,
  getBookingStatusMeta,
  newIdempotencyKey,
  normalizeBookingStatusKey,
} from '../../../utils';

export default function CustomerBookingDetails({ isDesigner = false }) {
  const { bookingId } = useParams();
  const {
    bookings,
    addToast,
    cancelBooking,
    rescheduleBooking,
    decideRescheduleRequest,
    checkInBooking,
    reportBookingNoShow,
    selectGroupStylist,
    fetchCancellationEligibility,
    fetchBookingRefunds,
    fetchReassignmentOptions,
    chooseReassignmentRecovery,
    refreshBookings,
  } = useApp();

  const booking = useMemo(() => {
    const fromState = (bookings || []).find((b) => b.id === bookingId || b.bookingReference === bookingId);
    return fromState || null;
  }, [bookings, bookingId]);

  const [directBooking, setDirectBooking] = useState(null);
  const activeBooking = booking || directBooking;

  const [eligibility, setEligibility] = useState(null);
  const [refundRecords, setRefundRecords] = useState([]);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState(0);
  const [noShowSecondsLeft, setNoShowSecondsLeft] = useState(0);
  const clockSkewMsRef = useRef(0);
  const expiredRefreshSentRef = useRef(false);

  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [isAdvancePayModalOpen, setIsAdvancePayModalOpen] = useState(false);

  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('BANK');
  const [emergencyRequest, setEmergencyRequest] = useState(false);
  const [cancelIdempotencyKey, setCancelIdempotencyKey] = useState(() => newIdempotencyKey('cancel'));
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const [isNoShowModalOpen, setIsNoShowModalOpen] = useState(false);
  const [noShowNote, setNoShowNote] = useState('');

  const [reassignmentOptions, setReassignmentOptions] = useState([]);
  const [loadingRecovery, setLoadingRecovery] = useState(false);
  const [selectedReplacementId, setSelectedReplacementId] = useState('');
  const [recoveryRefundMethod, setRecoveryRefundMethod] = useState('BANK');

  const backPath = isDesigner ? '/personal-stylist/bookings' : '/customer/bookings';

  const loadServerBookingDetails = useCallback(async () => {
    if (!bookingId) return;
    try {
      const { data } = await apiClient.get(`/bookings/${encodeURIComponent(bookingId)}`);
      if (data) setDirectBooking(data);
    } catch {
      // ignore if mocked/unavailable
    }
    try {
      const elig = await fetchCancellationEligibility(bookingId);
      setEligibility(elig);
      if (elig?.serverNow) {
        clockSkewMsRef.current = new Date(elig.serverNow).getTime() - Date.now();
      }
      expiredRefreshSentRef.current = false;
    } catch {
      // ignore
    }
    try {
      const list = await fetchBookingRefunds(bookingId);
      setRefundRecords(list);
    } catch {
      // ignore
    }
  }, [bookingId, fetchCancellationEligibility, fetchBookingRefunds]);

  useEffect(() => {
    void loadServerBookingDetails();
  }, [loadServerBookingDetails, booking?.status, booking?.paymentStatus, booking?.updatedAt]);

  // Live 10-minute grace period & 30-min no-show countdown ticks calibrated against serverNow
  useEffect(() => {
    const updateCountdowns = () => {
      const serverNowMs = Date.now() + clockSkewMsRef.current;

      const graceDeadlineIso = eligibility?.cancellationGraceDeadline || activeBooking?.cancellationGraceDeadline;
      const withinServerGrace = eligibility
        ? Boolean(eligibility.withinGracePeriod)
        : Boolean(activeBooking?.withinGracePeriod);

      if (graceDeadlineIso && withinServerGrace) {
        const diffSec = Math.max(0, Math.floor((new Date(graceDeadlineIso).getTime() - serverNowMs) / 1000));
        setGraceSecondsLeft(diffSec);
        if (diffSec === 0 && !expiredRefreshSentRef.current) {
          expiredRefreshSentRef.current = true;
          void loadServerBookingDetails();
        }
      } else {
        setGraceSecondsLeft(0);
      }

      if (activeBooking?.noShowGraceDeadline && activeBooking?.noShowStatus === 'REPORTED') {
        const diffNoShow = Math.max(0, Math.floor((new Date(activeBooking.noShowGraceDeadline).getTime() - serverNowMs) / 1000));
        setNoShowSecondsLeft(diffNoShow);
      } else {
        setNoShowSecondsLeft(0);
      }
    };

    updateCountdowns();
    const timer = setInterval(updateCountdowns, 1000);
    return () => clearInterval(timer);
  }, [eligibility, activeBooking, loadServerBookingDetails]);

  // Load alternative stylists if customer recovery choice is active
  useEffect(() => {
    if (isDesigner || !activeBooking?.reassignmentOffered) return;
    let active = true;
    setLoadingRecovery(true);
    fetchReassignmentOptions(activeBooking.id)
      .then((opts) => {
        if (active) setReassignmentOptions(opts);
      })
      .catch(() => {
        if (active) setReassignmentOptions([]);
      })
      .finally(() => {
        if (active) setLoadingRecovery(false);
      });
    return () => { active = false; };
  }, [isDesigner, activeBooking?.id, activeBooking?.reassignmentOffered, fetchReassignmentOptions]);

  // Load live available slots when reschedule modal date changes
  useEffect(() => {
    if (!isRescheduleOpen || !newDate || !activeBooking?.designerId) return;
    let active = true;
    setLoadingSlots(true);
    const dur = activeBooking.durationMinutes || 60;
    apiClient
      .get(`/availability/personal-stylists/${encodeURIComponent(activeBooking.designerId)}/slots?date=${encodeURIComponent(newDate)}&durationMinutes=${dur}`)
      .then(({ data }) => {
        if (!active) return;
        const slots = Array.isArray(data) ? data : [];
        setAvailableSlots(slots);
        if (slots.length > 0 && !slots.some((s) => s.startTime === newTime)) {
          setNewTime(slots[0].startTime);
        }
      })
      .catch(() => {
        if (active) setAvailableSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [isRescheduleOpen, newDate, activeBooking?.designerId, activeBooking?.durationMinutes]);

  if (!activeBooking) {
    return (
      <div style={{ width: '100%', maxWidth: '760px', margin: '40px auto', textAlign: 'center', background: '#FFFFFF', padding: '48px 24px', borderRadius: '24px', border: '1px solid #EDE9FE' }}>
        <Calendar size={40} color="#7C3AED" style={{ marginBottom: '12px', opacity: 0.7 }} />
        <h2 style={{ color: '#1E1B4B', marginBottom: '8px' }}>Booking Not Found</h2>
        <p style={{ color: '#6B7280', fontSize: '0.9rem', marginBottom: '20px' }}>
          We couldn&apos;t locate booking reference #{bookingId}.
        </p>
        <Link to={backPath} className="zorevi-btn zorevi-btn--primary">
          <ChevronLeft size={16} /> Back to My Bookings
        </Link>
      </div>
    );
  }

  const statusKey = normalizeBookingStatusKey(activeBooking.status);
  const statusMeta = getBookingStatusMeta(activeBooking.status);
  const designerFee = Number(activeBooking.designerFee || activeBooking.amount || 999);
  const advanceFee = Number(activeBooking.advanceAmount || Math.round(designerFee * 0.3));
  const remainingFee = Number(activeBooking.remainingAmount || designerFee - advanceFee);
  const paidAdvance = Number(activeBooking.paidAdvanceAmount || 0);
  const paidBalance = Number(activeBooking.paidBalanceAmount || 0);
  const balanceDue = Math.max(0, remainingFee - paidBalance);
  const isBalanceDue = !isDesigner && statusKey === 'completed' && balanceDue > 0;
  const isAdvancePaid = paidAdvance > 0 || activeBooking.paymentStatus === 'Advance Paid (30%)' || activeBooking.paymentStatus === 'Fully Paid';
  const isPaymentPending = statusKey === 'accepted' && !isAdvancePaid;

  const sessionTime = formatTime(activeBooking.time || activeBooking.startTime, '11:00 AM');
  const venueName = activeBooking.meetingLocation || activeBooking.mall?.name || activeBooking.location?.mallName || 'Shopping Hub Venue';
  const venueAddress = activeBooking.meetingAddress || activeBooking.location?.address || activeBooking.designerLocation || 'Hyderabad';
  const servicesList = Array.isArray(activeBooking.services) && activeBooking.services.length > 0
    ? activeBooking.services
    : [activeBooking.service || 'Personal Styling'];
  const clothingPref = activeBooking.preferences?.clothingPreference || activeBooking.clothingPreference || 'Contemporary & Occasion Wear';
  const colorPref = activeBooking.preferences?.colorPreferences || activeBooking.preferredColors || 'Tailored to occasion';
  const styleTags = activeBooking.preferences?.preferredStyles || activeBooking.preferredStyles || [];
  const outfitReqs = activeBooking.preferences?.outfitRequirements || activeBooking.requirements || activeBooking.notes || 'Curated styling recommendations matching modern aesthetics.';
  const specialNotes = activeBooking.preferences?.specialInstructions || activeBooking.specialInstructions || '';

  const isActionable = !['completed', 'cancelled', 'rejected'].includes(statusKey);
  const refundableAmount = paidAdvance + paidBalance;
  const inGraceWindow = isAdvancePaid && isActionable && Boolean(eligibility?.withinGracePeriod) && graceSecondsLeft > 0;
  const graceEnded = isAdvancePaid && isActionable && !inGraceWindow && Boolean(eligibility?.advancePaidAt || activeBooking.advancePaidAt);

  const handleOpenCancel = () => {
    setCancelReason('');
    setEmergencyRequest(false);
    setCancelIdempotencyKey(newIdempotencyKey('cancel'));
    setIsCancelConfirmOpen(true);
  };

  const handleCancelBooking = async () => {
    setSubmittingCancel(true);
    try {
      const reasonText = cancelReason.trim() || (
        isDesigner
          ? 'Personal stylist cancelled appointment'
          : (inGraceWindow ? 'Cancelled within 10-minute grace period' : 'Customer requested cancellation from booking details')
      );
      const result = await cancelBooking(
        activeBooking.id,
        reasonText,
        refundMethod,
        cancelIdempotencyKey,
        emergencyRequest
      );
      if (result) {
        setDirectBooking(result);
        setIsCancelConfirmOpen(false);
        await loadServerBookingDetails();
      }
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleOpenReschedule = () => {
    const minDate = activeBooking.date || new Date().toISOString().slice(0, 10);
    setNewDate(minDate);
    setNewTime(activeBooking.startTime || '11:00');
    setRescheduleNote('');
    setIsRescheduleOpen(true);
  };

  const handleRescheduleSubmit = async () => {
    if (!newDate || !newTime) {
      addToast('Please choose an available date and time slot.', 'error');
      return;
    }
    const updated = await rescheduleBooking(activeBooking.id, newDate, newTime, rescheduleNote.trim() || 'Customer requested a reschedule.');
    if (updated) {
      setDirectBooking(updated);
      setIsRescheduleOpen(false);
    }
  };

  const handleRecoveryRefund = async () => {
    const res = await chooseReassignmentRecovery(activeBooking.id, {
      choice: 'REFUND',
      refundMethod: recoveryRefundMethod,
      reason: 'Customer chose 100% full advance refund after stylist cancellation',
      idempotencyKey: newIdempotencyKey('rec-ref'),
    });
    if (res) {
      setDirectBooking(res);
      await loadServerBookingDetails();
    }
  };

  const handleRecoveryReassign = async () => {
    if (!selectedReplacementId) {
      addToast('Select an available replacement stylist to consent to free reassignment.', 'error');
      return;
    }
    const res = await chooseReassignmentRecovery(activeBooking.id, {
      choice: 'REASSIGN',
      targetPersonalStylistId: selectedReplacementId,
      reason: 'Customer consented to free stylist reassignment',
    });
    if (res) {
      setDirectBooking(res);
      await refreshBookings();
    }
  };

  const handleDownloadInvoice = () => {
    addToast(`Generating demo receipt summary for Booking #${activeBooking.id}`, 'info');
  };

  return (
    <div style={{ width: '100%', maxWidth: '1100px', margin: '0 auto', paddingBottom: '60px' }}>
      <div style={{ marginBottom: '16px' }}>
        <Link
          to={backPath}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#6B7280', fontSize: '0.85rem', textDecoration: 'none' }}
        >
          <ChevronLeft size={16} /> Back to My Bookings
        </Link>
      </div>

      {/* Title & Status Badges */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', fontWeight: '850', color: '#1E1B4B', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            Booking Details #{activeBooking.id}
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
            Submitted on <strong>{formatDateTime(activeBooking.createdAt || activeBooking.submittedAt)}</strong> • Demo Booking &amp; Policy Engine
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              fontWeight: '700',
              fontSize: '0.82rem',
              background: statusMeta.bg,
              color: statusMeta.color,
              border: `1px solid ${statusMeta.border}`,
            }}
          >
            {statusMeta.label}
          </span>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: '9999px',
              fontWeight: '600',
              fontSize: '0.8rem',
              background: '#F5F0FF',
              color: '#7C3AED',
              border: '1px solid #DDD6FE',
            }}
          >
            {activeBooking.paymentStatus || 'Unpaid'}
          </span>
          {activeBooking.reassignedFromReference && (
            <span style={{ padding: '6px 12px', borderRadius: '9999px', fontWeight: '700', fontSize: '0.78rem', background: '#ECFDF5', color: '#047857', border: '1px solid #6EE7B7' }}>
              Reassigned from #{activeBooking.reassignedFromReference}
            </span>
          )}
        </div>
      </div>

      {/* Payment Pending Notice */}
      {!isDesigner && isPaymentPending && (
        <div style={{ background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', border: '1.5px solid #6EE7B7', borderRadius: '20px', padding: '20px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ maxWidth: 660 }}>
            <strong style={{ fontSize: '1.05rem', color: '#065F46', display: 'block', marginBottom: 4 }}>
              Stylist Confirmed — Pay 30% Advance (₹{advanceFee})
            </strong>
            <p style={{ margin: '0 0 6px', fontSize: '0.86rem', color: '#047857' }}>
              Your payment is being processed. The cancellation grace period will begin after payment confirmation.
            </p>
            <small style={{ fontWeight: 700, color: '#065F46' }}>DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED</small>
          </div>
          <Link
            to={`/customer/checkout?bookingReference=${encodeURIComponent(activeBooking.id)}&stage=ADVANCE`}
            className="zorevi-btn zorevi-btn--primary"
            style={{ background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)' }}
          >
            <CreditCard size={16} />
            <span>Pay 30% Advance (₹{advanceFee})</span>
          </Link>
        </div>
      )}

      {/* CRITICAL: Live 10-Minute Cancellation Grace Period Banner */}
      {!isDesigner && inGraceWindow && (
        <div
          role="region"
          aria-label="10-minute cancellation grace period"
          style={{
            background: 'linear-gradient(135deg, #F5F0FF 0%, #EDE9FE 100%)',
            border: '2px solid #8B5CF6',
            borderRadius: '22px',
            padding: '20px 24px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            boxShadow: '0 10px 28px rgba(109, 40, 217, 0.12)',
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, background: '#7C3AED', color: '#FFFFFF', fontSize: '0.76rem', fontWeight: 800, marginBottom: 8 }}>
              <Timer size={14} /> 10-MINUTE PENALTY-FREE GRACE PERIOD ACTIVE • {formatCountdownSeconds(graceSecondsLeft)} LEFT
            </div>
            <p style={{ margin: '0 0 6px', fontSize: '0.96rem', fontWeight: 700, color: '#2B1454' }}>
              You can cancel this booking within the next 10 minutes and receive a full refund of your advance payment.
            </p>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#5B5170' }}>
              Deadline: <strong>{formatDateTime(eligibility?.cancellationGraceDeadline || activeBooking.cancellationGraceDeadline)}</strong> • Expected demo refund: <strong>{formatCurrency(eligibility?.expectedRefundAmount ?? paidAdvance)} (100% of advance)</strong> • Applies even for short-notice appointments within 24 hours.
            </p>
          </div>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--primary"
            style={{ background: '#DC2626', boxShadow: '0 6px 18px rgba(220, 38, 38, 0.28)' }}
            onClick={handleOpenCancel}
          >
            <Ban size={15} /> Cancel Booking (100% Demo Refund)
          </button>
        </div>
      )}

      {/* Post-Grace Standard Policy Banner */}
      {!isDesigner && graceEnded && (
        <div
          role="note"
          style={{
            background: '#FAF5FF',
            border: '1.5px solid #DDD6FE',
            borderRadius: '18px',
            padding: '16px 20px',
            marginBottom: '20px',
            fontSize: '0.88rem',
            color: '#4B5563',
          }}
        >
          <strong style={{ color: '#2B1454', display: 'block', marginBottom: 4 }}>
            Your 10-minute cancellation grace period has ended. The standard cancellation and refund policy now applies.
          </strong>
          <span>
            {eligibility?.policyMessage}
            {eligibility?.requiresAdminReview && ' Late or emergency cancellations can be submitted below for Admin policy review.'}
          </span>
        </div>
      )}

      {/* Balance Due After Session Completion */}
      {isBalanceDue && (
        <div style={{ background: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)', border: '1.5px solid #FDBA74', borderRadius: '20px', padding: '20px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <strong style={{ fontSize: '1.05rem', color: '#9A3412', display: 'block', marginBottom: 4 }}>
              Session Complete — Remaining 70% Balance Due
            </strong>
            <p style={{ margin: '0 0 4px', fontSize: '0.85rem', color: '#C2410C' }}>
              Pay the remaining ₹{balanceDue.toFixed(2)} in demo checkout to complete payment and unlock reviews.
            </p>
            <small style={{ color: '#9A3412', fontWeight: 700 }}>DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED</small>
          </div>
          <Link
            to={`/customer/checkout?bookingReference=${encodeURIComponent(activeBooking.id)}&stage=BALANCE`}
            className="zorevi-btn zorevi-btn--primary"
          >
            <CreditCard size={16} /> Pay Remaining Balance
          </Link>
        </div>
      )}

      {/* Stylist Cancellation / No-Show Customer Recovery Choice (Mandatory Consent) */}
      {!isDesigner && activeBooking.reassignmentOffered && (
        <div style={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #F5F3FF 100%)', border: '2px solid #818CF8', borderRadius: '22px', padding: '22px 24px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <ShieldAlert size={20} color="#4F46E5" />
            <strong style={{ fontSize: '1.08rem', color: '#1E1B4B' }}>
              Stylist Unavailable — Choose Full Refund or Free Reassignment
            </strong>
          </div>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: '#4B5563' }}>
            Zorevi never automatically reassigns your appointment without your consent. Choose between an immediate 100% demo advance refund ({formatCurrency(paidAdvance)}) or free reassignment to an available personal stylist:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div style={{ background: '#FFFFFF', borderRadius: 16, padding: 16, border: '1px solid #DDD6FE' }}>
              <strong style={{ color: '#1E1B4B', display: 'block', marginBottom: 8 }}>Option 1: 100% Full Advance Refund (Demo)</strong>
              <select
                className="zorevi-input"
                value={recoveryRefundMethod}
                onChange={(e) => setRecoveryRefundMethod(e.target.value)}
                style={{ marginBottom: 10 }}
              >
                <option value="BANK">Demo Bank / Source Reversal</option>
                <option value="WALLET">Demo ZorWallet Credit</option>
              </select>
              <button type="button" className="zorevi-btn zorevi-btn--primary zorevi-btn--full" onClick={handleRecoveryRefund}>
                Claim Full Advance Refund ({formatCurrency(paidAdvance)})
              </button>
            </div>

            <div style={{ background: '#FFFFFF', borderRadius: 16, padding: 16, border: '1px solid #DDD6FE' }}>
              <strong style={{ color: '#1E1B4B', display: 'block', marginBottom: 8 }}>Option 2: Free Stylist Reassignment (Same Advance)</strong>
              {loadingRecovery ? (
                <p style={{ fontSize: '0.84rem', color: '#6B7280' }}>Checking available alternative stylists…</p>
              ) : reassignmentOptions.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: '#6B7280' }}>No alternative stylists are currently open for this exact time slot. You can claim a full refund.</p>
              ) : (
                <>
                  <select
                    className="zorevi-input"
                    value={selectedReplacementId}
                    onChange={(e) => setSelectedReplacementId(e.target.value)}
                    style={{ marginBottom: 10 }}
                  >
                    <option value="">Choose replacement personal stylist…</option>
                    {reassignmentOptions.map((opt) => (
                      <option key={opt.personalStylistId || opt.designerId} value={opt.personalStylistId || opt.designerId}>
                        {opt.displayName} ({opt.city}) {opt.lastMinuteSlotOffer ? '• Last-Minute Open' : ''}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--full" onClick={handleRecoveryReassign}>
                    <Users size={15} /> Consent &amp; Reassign Free of Charge
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pending Customer Reschedule Request */}
      {activeBooking.rescheduleStatus === 'REQUESTED' && (
        <div style={{ background: '#FFFBEB', border: '1.5px solid #FCD34D', borderRadius: '18px', padding: '16px 20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ color: '#92400E', fontSize: '0.88rem' }}>
            <strong>Reschedule Requested:</strong> {formatDate(activeBooking.rescheduleRequestedDate, activeBooking.rescheduleRequestedDate)} at {formatTime(activeBooking.rescheduleRequestedTime)}
            {activeBooking.rescheduleNote && <div>Reason: {activeBooking.rescheduleNote}</div>}
          </div>
          {isDesigner && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm" onClick={() => decideRescheduleRequest(activeBooking.id, true, 'Stylist approved requested reschedule')}>
                Approve New Slot
              </button>
              <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={() => decideRescheduleRequest(activeBooking.id, false, 'Requested slot unavailable')}>
                Keep Original Slot
              </button>
            </div>
          )}
        </div>
      )}

      {/* No-Show Grace Period / Check-In Alert */}
      {activeBooking.noShowStatus && activeBooking.noShowStatus !== 'NONE' && (
        <div style={{ background: activeBooking.noShowStatus === 'REPORTED' ? '#FEF2F2' : '#F5F0FF', border: '1.5px solid #FECACA', borderRadius: '18px', padding: '16px 20px', marginBottom: '20px', color: '#7F1D1D', fontSize: '0.88rem' }}>
          {activeBooking.noShowStatus === 'CHECKED_IN' && (
            <span><UserCheck size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} /><strong>Stylist Checked In:</strong> {activeBooking.designerName} arrived at {formatDateTime(activeBooking.checkedInAt)}.</span>
          )}
          {activeBooking.noShowStatus === 'REPORTED' && (
            <span>
              <AlertTriangle size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              <strong>No-Show Reported (30-Min Grace Period):</strong>{' '}
              {noShowSecondsLeft > 0
                ? `${formatCountdownSeconds(noShowSecondsLeft)} remaining before Admin verification review.`
                : 'Grace period elapsed — awaiting Admin verification before any advance allocation.'}
            </span>
          )}
          {activeBooking.noShowStatus === 'VERIFIED_CUSTOMER_NO_SHOW' && (
            <span><strong>Admin Verified Customer No-Show:</strong> Advance settlement reviewed and finalized by Admin.</span>
          )}
          {activeBooking.noShowStatus === 'VERIFIED_STYLIST_NO_SHOW' && (
            <span><strong>Stylist No-Show Recorded:</strong> Eligible for full demo refund or free reassignment.</span>
          )}
          {activeBooking.noShowStatus === 'ADMIN_EXCEPTION' && (
            <span><strong>Admin Exception Applied:</strong> No-show flag dismissed under Admin exception policy.</span>
          )}
        </div>
      )}

      {/* Multi-stylist Booking Group Confirmation */}
      {!isDesigner && activeBooking.bookingGroupId && ['pending', 'accepted'].includes(statusKey) && (
        <div style={{ background: '#F5F0FF', border: '1.5px solid #C4B5FD', borderRadius: '18px', padding: '16px 20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ fontSize: '0.86rem', color: '#4C1D95' }}>
            <strong>Grouped Stylist Request:</strong> Confirming this stylist will atomically release any sibling stylist requests in group #{String(activeBooking.bookingGroupId).slice(0, 8)}.
          </div>
          <button type="button" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm" onClick={() => selectGroupStylist(activeBooking.id)}>
            Select This Stylist &amp; Release Others
          </button>
        </div>
      )}

      {/* Alternative slot / Decline / Cancel notice */}
      {statusKey === 'alternative' && activeBooking.proposedDate && (
        <div style={{ background: '#EFF6FF', border: '1.5px solid #93C5FD', borderRadius: '18px', padding: '16px 20px', marginBottom: '20px', color: '#1E40AF', fontSize: '0.88rem' }}>
          <strong>Alternative Slot Proposed by {activeBooking.designerName}:</strong>{' '}
          {formatDate(activeBooking.proposedDate, activeBooking.proposedDate)} at {activeBooking.proposedTime}
          {activeBooking.designerNote && <p style={{ margin: '6px 0 0', color: '#1E3A8A' }}>{activeBooking.designerNote}</p>}
        </div>
      )}

      {(statusKey === 'rejected' || statusKey === 'cancelled') && (activeBooking.declineReason || activeBooking.cancellationReason || activeBooking.cancelReason) && (
        <div style={{ background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: '18px', padding: '16px 20px', marginBottom: '20px', color: '#991B1B', fontSize: '0.88rem' }}>
          <strong>{statusKey === 'rejected' ? 'Request Declined:' : 'Booking Cancelled:'}</strong>{' '}
          {activeBooking.declineReason || activeBooking.cancellationReason || activeBooking.cancelReason}
        </div>
      )}

      {/* Top Banner Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE', padding: '24px', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.04)', marginBottom: '24px' }}>
        <div style={{ borderRadius: '16px', overflow: 'hidden', height: '160px', background: '#F5F0FF' }}>
          <GlobalProfileImage
            userId={activeBooking.designerId}
            fallbackImage={resolveStylistImage({ id: activeBooking.designerId, name: activeBooking.designerName, avatar: activeBooking.designerAvatar })}
            alt={activeBooking.designerName || 'Styling'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 10px 0' }}>
            {activeBooking.occasion || 'Styling'} Session
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '0.85rem', color: '#4B5563' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#7C3AED" /> <strong>Session:</strong> {formatDate(activeBooking.date, activeBooking.date)} • {sessionTime}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={14} color="#7C3AED" /> <strong>Submitted:</strong> {formatDateTime(activeBooking.createdAt || activeBooking.submittedAt)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={14} color="#7C3AED" /> {venueName} ({venueAddress})
            </span>
            {activeBooking.meetingType && <span>Session Format: <strong>{activeBooking.meetingType}</strong></span>}
          </div>
        </div>

        <div style={{ background: '#FAF5FF', border: '1px solid #DDD6FE', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>Stylist Service Fee (Not Shopping Budget)</span>
            <div style={{ fontSize: '1.5rem', fontWeight: '850', color: '#7C3AED', margin: '2px 0' }}>
              ₹{designerFee}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#4B5563', lineHeight: 1.5 }}>
              <div>30% Advance: <strong>₹{advanceFee}</strong> ({isAdvancePaid ? 'Paid in Demo' : 'Due after approval'})</div>
              <div>Remaining 70%: <strong>₹{remainingFee}</strong> ({statusKey === 'completed' ? `₹${balanceDue.toFixed(2)} due` : 'Due after completion'})</div>
            </div>
          </div>

          <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" style={{ marginTop: '10px' }} onClick={handleDownloadInvoice}>
            <FileText size={13} /> Demo Receipt Summary
          </button>
        </div>
      </div>

      {/* Refund Ledger Card (if any refund exists) */}
      {refundRecords.length > 0 && (
        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px', marginBottom: '24px' }}>
          <h4 style={{ fontSize: '0.88rem', color: '#7C3AED', textTransform: 'uppercase', fontWeight: '700', marginBottom: '12px' }}>
            Refund Tracking &amp; Ledger
          </h4>
          <div style={{ display: 'grid', gap: 10 }}>
            {refundRecords.map((r) => (
              <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '12px 14px', borderRadius: 14, background: '#FAF7FF', border: '1px solid #E9DDF8' }}>
                <div>
                  <strong style={{ color: '#1E1B4B' }}>{formatCurrency(r.amount)}</strong>{' '}
                  <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>
                    • Method: {r.refundMethod || 'BANK'} {r.gracePeriodApplied ? '• 10-Min Grace Period (100%)' : r.policyReason ? `• ${r.policyReason}` : ''}
                  </span>
                  <div style={{ fontSize: '0.78rem', color: '#5B5568', marginTop: 2 }}>{r.reason}</div>
                  {r.providerReference && <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: 2 }}>Demo Reference: {r.providerReference}</div>}
                </div>
                <span style={{ padding: '4px 10px', borderRadius: 999, fontWeight: 700, fontSize: '0.75rem', background: r.status === 'PAID' ? '#ECFDF5' : r.status === 'FAILED' ? '#FEF2F2' : '#FEF3C7', color: r.status === 'PAID' ? '#047857' : r.status === 'FAILED' ? '#DC2626' : '#B45309' }}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Services & Preferences */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px' }}>
          <h4 style={{ fontSize: '0.88rem', color: '#7C3AED', textTransform: 'uppercase', fontWeight: '700', marginBottom: '12px' }}>
            Selected Styling Services &amp; Preferences
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
            {servicesList.map((srv, idx) => (
              <span key={`${srv}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '9999px', background: '#F5F0FF', border: '1px solid #DDD6FE', color: '#5B21B6', fontSize: '0.8rem', fontWeight: '600' }}>
                <Sparkles size={12} /> {srv}
              </span>
            ))}
          </div>
          <div style={{ fontSize: '0.84rem', color: '#4B5563', display: 'grid', gap: 6 }}>
            <div>Shopping Budget (Retail Spend Only): <strong>{activeBooking.shoppingBudget || 'Up to ₹20,000'}</strong></div>
            <div>Style Preference: <strong>{clothingPref}{styleTags.length > 0 ? ` (${styleTags.join(', ')})` : ''}</strong></div>
            <div>Preferred Colors: <strong>{colorPref}</strong></div>
            <div>Notes: {outfitReqs}{specialNotes && specialNotes !== outfitReqs ? ` (${specialNotes})` : ''}</div>
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px' }}>
          <h4 style={{ fontSize: '0.88rem', color: '#7C3AED', textTransform: 'uppercase', fontWeight: '700', marginBottom: '12px' }}>
            Stylist &amp; Meeting Details
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' }}>
            <GlobalProfileImage
              userId={activeBooking.designerId}
              fallbackImage={resolveStylistImage({ id: activeBooking.designerId, name: activeBooking.designerName, avatar: activeBooking.designerAvatar })}
              alt={activeBooking.designerName || 'Personal stylist'}
              style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #DDD6FE' }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <strong style={{ fontSize: '1rem', color: '#1E1B4B' }}>{activeBooking.designerName}</strong>
                <CheckCircle2 size={16} color="#7C3AED" />
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>
                {activeBooking.meetingPoint ? `Meeting Point: ${activeBooking.meetingPoint}` : venueName}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!isDesigner && (
              <Link to={`/customer/personal-stylists/${activeBooking.designerId}`} className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">
                View Stylist Profile
              </Link>
            )}
            <Link to={`/${isDesigner ? 'designer' : 'customer'}/bookings/${activeBooking.id}/messages`} className="zorevi-btn zorevi-btn--primary zorevi-btn--sm">
              <MessageSquare size={13} /> Real-Time Chat
            </Link>
          </div>
        </div>
      </div>

      {/* Action Toolbar */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', background: '#FFFFFF', padding: '20px', borderRadius: '20px', border: '1px solid #EDE9FE' }}>
        <Link to={`/${isDesigner ? 'designer' : 'customer'}/bookings/${activeBooking.id}/messages`} className="zorevi-btn zorevi-btn--primary">
          <MessageSquare size={16} /> Open Real-Time Chat
        </Link>

        {!isDesigner && ['accepted', 'confirmed'].includes(statusKey) && activeBooking.rescheduleStatus !== 'REQUESTED' && (
          <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={handleOpenReschedule}>
            <RefreshCw size={15} /> Request Reschedule
          </button>
        )}

        {isDesigner && statusKey === 'confirmed' && !activeBooking.checkedInAt && (
          <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => checkInBooking(activeBooking.id)}>
            <UserCheck size={15} /> Check In at Venue
          </button>
        )}

        {isDesigner && statusKey === 'confirmed' && activeBooking.checkedInAt && activeBooking.noShowStatus !== 'REPORTED' && (
          <button type="button" className="zorevi-btn zorevi-btn--outline" style={{ color: '#B45309', borderColor: '#FCD34D' }} onClick={() => setIsNoShowModalOpen(true)}>
            <AlertTriangle size={15} /> Report Customer No-Show
          </button>
        )}

        {!isDesigner && statusKey === 'confirmed' && activeBooking.noShowStatus !== 'VERIFIED_STYLIST_NO_SHOW' && (
          <button type="button" className="zorevi-btn zorevi-btn--outline" style={{ color: '#B45309', borderColor: '#FCD34D' }} onClick={() => setIsNoShowModalOpen(true)}>
            <AlertTriangle size={15} /> Report Stylist No-Show
          </button>
        )}

        {isActionable && (
          <button
            type="button"
            className="zorevi-btn zorevi-btn--ghost"
            style={{ color: '#EF4444' }}
            onClick={handleOpenCancel}
          >
            <Ban size={15} /> {isDesigner ? 'Cancel Appointment' : 'Cancel Booking'}
          </button>
        )}
      </div>

      {isAdvancePayModalOpen && (
        <BookingModal
          isOpen={isAdvancePayModalOpen}
          onClose={() => setIsAdvancePayModalOpen(false)}
          bookingToPay={activeBooking}
          initialStep={9}
        />
      )}

      {/* Cancellation Confirmation Dialog */}
      <Modal
        isOpen={isCancelConfirmOpen}
        onClose={() => setIsCancelConfirmOpen(false)}
        title={isDesigner ? 'Cancel appointment as stylist?' : 'Confirm booking cancellation'}
        maxWidth="520px"
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ padding: '10px 12px', borderRadius: 12, background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem', fontWeight: 700 }}>
            DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED
          </div>

          {!isDesigner && inGraceWindow && (
            <div style={{ padding: '12px 14px', borderRadius: 12, background: '#ECFDF5', border: '1px solid #6EE7B7', color: '#065F46', fontSize: '0.86rem' }}>
              <strong>10-Minute Grace Period Active ({formatCountdownSeconds(graceSecondsLeft)} remaining):</strong> You will receive a <strong>100% demo advance refund of {formatCurrency(paidAdvance)}</strong>.
            </div>
          )}

          {!isDesigner && graceEnded && (
            <div style={{ padding: '12px 14px', borderRadius: 12, background: '#FAF5FF', border: '1px solid #DDD6FE', color: '#4B5563', fontSize: '0.86rem' }}>
              <strong>Grace period ended:</strong> Your 10-minute cancellation grace period has ended. The standard cancellation and refund policy applies{eligibility?.expectedRefundAmount != null ? ` (Estimated demo refund: ${formatCurrency(eligibility.expectedRefundAmount)})` : ' (Submitted for Admin policy review)'}.
            </div>
          )}

          {isDesigner && refundableAmount > 0 && (
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#4B5563' }}>
              Cancelling as stylist immediately offers the customer a choice of <strong>100% demo advance refund ({formatCurrency(refundableAmount)})</strong> or <strong>free stylist reassignment</strong>.
            </p>
          )}

          {!isDesigner && refundableAmount > 0 && (
            <div>
              <label className="zorevi-form-label" htmlFor="cancel-refund-method">Demo Refund Destination</label>
              <select id="cancel-refund-method" className="zorevi-input" value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>
                <option value="BANK">Demo Original Payment Source</option>
                <option value="WALLET">Demo ZorWallet Balance</option>
              </select>
            </div>
          )}

          {!isDesigner && graceEnded && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#1E1B4B' }}>
              <input type="checkbox" checked={emergencyRequest} onChange={(e) => setEmergencyRequest(e.target.checked)} />
              <span>Request Admin emergency cancellation exception review</span>
            </label>
          )}

          <div>
            <label className="zorevi-form-label" htmlFor="cancel-reason-input">Cancellation Reason</label>
            <textarea
              id="cancel-reason-input"
              rows={3}
              className="zorevi-input"
              placeholder="Optional reason for cancellation or Admin review..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zorevi-btn zorevi-btn--ghost" onClick={() => setIsCancelConfirmOpen(false)}>Keep booking</button>
            <button type="button" className="zorevi-btn zorevi-btn--primary" style={{ background: '#DC2626' }} disabled={submittingCancel} onClick={handleCancelBooking}>
              {submittingCancel ? 'Cancelling…' : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      </Modal>

      {/* No-Show Modal */}
      <Modal
        isOpen={isNoShowModalOpen}
        onClose={() => setIsNoShowModalOpen(false)}
        title={isDesigner ? 'Report Customer No-Show' : 'Report Stylist No-Show'}
        maxWidth="460px"
      >
        <p style={{ fontSize: '0.86rem', color: '#4B5563', marginBottom: 12 }}>
          {isDesigner
            ? 'This notifies the customer and begins the approved 30-minute grace period. After 30 minutes, Admin verification is required before any advance allocation.'
            : 'Reporting a stylist no-show releases this appointment so you can choose a full demo advance refund or free stylist reassignment.'}
        </p>
        <textarea
          rows={3}
          className="zorevi-input"
          placeholder="Add details or arrival timing notes..."
          value={noShowNote}
          onChange={(e) => setNoShowNote(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
          <button type="button" className="zorevi-btn zorevi-btn--ghost" onClick={() => setIsNoShowModalOpen(false)}>Cancel</button>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--primary"
            onClick={async () => {
              const updated = await reportBookingNoShow(activeBooking.id, noShowNote);
              if (updated) {
                setDirectBooking(updated);
                setIsNoShowModalOpen(false);
              }
            }}
          >
            Submit Report
          </button>
        </div>
      </Modal>

      {/* Availability-checked Reschedule Modal */}
      {isRescheduleOpen && (
        <Modal
          isOpen={isRescheduleOpen}
          onClose={() => setIsRescheduleOpen(false)}
          title="Request Session Reschedule"
          maxWidth="480px"
        >
          <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '14px' }}>
            Choose an open slot from {activeBooking.designerName}&apos;s live availability. Your existing advance payment stays applied and the 10-minute grace window does not reset.
          </p>

          <div className="zorevi-form-group">
            <label className="zorevi-form-label" htmlFor="reschedule-date">New Date</label>
            <input
              id="reschedule-date"
              type="date"
              className="zorevi-input"
              min={new Date().toISOString().slice(0, 10)}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
          </div>

          <div className="zorevi-form-group" style={{ marginTop: '14px' }}>
            <label className="zorevi-form-label" htmlFor="reschedule-time">Available Time Slot</label>
            {loadingSlots ? (
              <p style={{ fontSize: '0.82rem', color: '#6B7280' }}>Loading stylist slots…</p>
            ) : availableSlots.length > 0 ? (
              <select
                id="reschedule-time"
                className="zorevi-input"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              >
                {availableSlots.map((slot) => (
                  <option key={slot.startTime} value={slot.startTime}>
                    {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                  </option>
                ))}
              </select>
            ) : (
              <p style={{ fontSize: '0.82rem', color: '#DC2626' }}>No open slots found on {newDate}. Choose another date.</p>
            )}
          </div>

          <div className="zorevi-form-group" style={{ marginTop: '14px' }}>
            <label className="zorevi-form-label" htmlFor="reschedule-note">Note for Stylist</label>
            <input
              id="reschedule-note"
              type="text"
              className="zorevi-input"
              placeholder="Optional reason for rescheduling..."
              value={rescheduleNote}
              onChange={(e) => setRescheduleNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
            <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setIsRescheduleOpen(false)}>Back</button>
            <button type="button" className="zorevi-btn zorevi-btn--primary" disabled={availableSlots.length === 0} onClick={handleRescheduleSubmit}>
              Send Reschedule Request
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
