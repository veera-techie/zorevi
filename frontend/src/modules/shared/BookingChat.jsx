import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Send, MapPin, Clock, Check, CheckCheck, CheckCircle2, Navigation,
  AlertCircle, HelpCircle, Lock, ChevronLeft, Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import apiClient from '../../services/apiClient';
import GlobalProfileImage from '../../components/common/GlobalProfileImage';
import { getGooglePlaceUrl } from '../../services/googlePlacesService';
import { REAL_FASHION_HUBS } from '../../services/fashionHubsService';
import { formatDate, formatTime, normalizeBookingStatusKey } from '../../utils';
import './BookingChat.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

function getBookingGoogleMapsUrl(booking) {
  const hubKey = booking.hubKey || '';
  const hub = REAL_FASHION_HUBS.find((item) => item.id === hubKey || item.googlePlaceId === hubKey);
  const googlePlaceId = hub?.googlePlaceId || (/^ChI[A-Za-z0-9_-]+$/.test(hubKey) ? hubKey : null);
  const latitude = booking.location?.lat ?? booking.latitude ?? hub?.lat;
  const longitude = booking.location?.lng ?? booking.longitude ?? hub?.lng;
  const venueName = booking.meetingLocation || booking.location?.mallName || hub?.name || '';
  const address = booking.meetingAddress || booking.location?.address || hub?.address || '';

  if (!googlePlaceId && latitude != null && longitude != null
    && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))) {
    const params = new URLSearchParams({ api: '1', query: `${latitude},${longitude}` });
    return `https://www.google.com/maps/search/?${params.toString()}`;
  }

  return getGooglePlaceUrl({
    googlePlaceId,
    name: venueName,
    address,
    locality: hub?.locality || booking.location?.locality,
  });
}

function mapServerMessage(item) {
  return {
    id: item.id,
    senderId: item.senderId,
    text: item.message,
    deliveredAt: item.deliveredAt || item.createdAt,
    readAt: item.readAt || null,
    timestamp: item.createdAt,
    type: 'text',
  };
}

export default function BookingChat({ isDesigner = false, role: requestedRole }) {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const { addToast, bookings } = useApp();

  const userBookings = (bookings || []).filter(
    (b) => b.customerId === user?.id || b.designerId === user?.id
  );
  const [freshBooking, setFreshBooking] = useState(null);
  const contextBooking = userBookings.find((b) => b.id === bookingId || b.bookingReference === bookingId)
    || userBookings[0]
    || null;
  const currentBooking = (freshBooking && (!bookingId || freshBooking.id === bookingId || freshBooking.bookingReference === bookingId))
    ? freshBooking
    : contextBooking;

  const activeReference = bookingId || currentBooking?.bookingReference || currentBooking?.id || '';
  const role = requestedRole || (isDesigner ? 'designer' : 'customer');
  const isCustomer = role === 'customer';
  const partnerName = currentBooking ? (isCustomer ? currentBooking.designerName : currentBooking.customerName) : '';
  const partnerAvatar = currentBooking ? (isCustomer ? currentBooking.designerAvatar : currentBooking.customerAvatar) : '';
  const partnerUserId = currentBooking ? (isCustomer ? currentBooking.designerId : currentBooking.customerId) : null;

  const [messages, setMessages] = useState([]);
  const [chatError, setChatError] = useState('');
  const [inputText, setInputText] = useState('');
  const [hasArrived, setHasArrived] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportCategory, setSupportCategory] = useState('Meeting Point Discrepancy');
  const [supportDescription, setSupportDescription] = useState('');
  const [submittingSupport, setSubmittingSupport] = useState(false);
  const messageStreamRef = useRef(null);
  const shouldScrollToBottomRef = useRef(false);

  const statusKey = normalizeBookingStatusKey(currentBooking?.status);
  const isSessionClosed = !currentBooking || ['completed', 'cancelled', 'rejected'].includes(statusKey);

  const markMessagesAsRead = useCallback(async (ref) => {
    if (!ref) return;
    try {
      await apiClient.post(`/bookings/${encodeURIComponent(ref)}/chat/read`, {});
    } catch {
      // non-fatal
    }
  }, []);

  // Reset stale state whenever booking changes
  useEffect(() => {
    setMessages([]);
    setChatError('');
    setHasArrived(false);
    setFreshBooking(null);
    shouldScrollToBottomRef.current = false;
    window.scrollTo(0, 0);
    if (messageStreamRef.current) messageStreamRef.current.scrollTop = 0;
  }, [activeReference]);

  // Fetch authoritative booking state + message history + send initial read receipt
  useEffect(() => {
    if (!activeReference) return undefined;
    let active = true;

    const loadChatAndBooking = async () => {
      try {
        const [{ data: bookingData }, { data: msgList }] = await Promise.all([
          apiClient.get(`/bookings/${encodeURIComponent(activeReference)}`),
          apiClient.get(`/bookings/${encodeURIComponent(activeReference)}/chat/messages`),
        ]);
        if (!active) return;
        if (bookingData) setFreshBooking(bookingData);
        if (Array.isArray(msgList)) {
          shouldScrollToBottomRef.current = true;
          setMessages(msgList.map(mapServerMessage));
          setChatError('');
          if (msgList.some((m) => m.senderId !== user?.id && !m.readAt)) {
            void markMessagesAsRead(activeReference);
          }
        }
      } catch (error) {
        if (active) setChatError(error.message || 'Could not load booking conversation.');
      }
    };

    void loadChatAndBooking();

    // Connect real-time SSE stream for instant messages and read receipts
    let eventSource;
    try {
      eventSource = new EventSource(
        `${API_BASE_URL}/bookings/${encodeURIComponent(activeReference)}/chat/stream`,
        { withCredentials: true }
      );
      eventSource.addEventListener('CONNECTED', () => {
        if (active) setStreamConnected(true);
      });
      eventSource.addEventListener('MESSAGE', (evt) => {
        if (!active) return;
        try {
          const item = JSON.parse(evt.data);
          shouldScrollToBottomRef.current = true;
          setMessages((prev) => {
            if (prev.some((m) => m.id === item.id)) return prev;
            return [...prev, mapServerMessage(item)];
          });
          if (item.senderId !== user?.id) {
            void markMessagesAsRead(activeReference);
          }
        } catch {
          // ignore malformed event
        }
      });
      eventSource.addEventListener('READ_RECEIPT', (evt) => {
        if (!active) return;
        try {
          const receipt = JSON.parse(evt.data);
          const idSet = new Set(receipt.messageIds || []);
          setMessages((prev) =>
            prev.map((m) => (idSet.has(m.id) ? { ...m, readAt: receipt.readAt, deliveredAt: m.deliveredAt || receipt.readAt } : m))
          );
        } catch {
          // ignore
        }
      });
      eventSource.onerror = () => {
        if (active) setStreamConnected(false);
      };
    } catch {
      setStreamConnected(false);
    }

    // Periodic silent reconciliation when tab visible in case proxies drop SSE
    const poll = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      apiClient.get(`/bookings/${encodeURIComponent(activeReference)}/chat/messages`)
        .then(({ data }) => {
          if (!active || !Array.isArray(data)) return;
          setMessages(data.map(mapServerMessage));
          if (data.some((m) => m.senderId !== user?.id && !m.readAt)) {
            void markMessagesAsRead(activeReference);
          }
        })
        .catch(() => {});
    }, 8000);

    return () => {
      active = false;
      setStreamConnected(false);
      clearInterval(poll);
      if (eventSource) eventSource.close();
    };
  }, [activeReference, user?.id, markMessagesAsRead]);

  useEffect(() => {
    if (!shouldScrollToBottomRef.current) return;
    const stream = messageStreamRef.current;
    if (stream) stream.scrollTop = stream.scrollHeight;
    shouldScrollToBottomRef.current = false;
  }, [messages]);

  if (!currentBooking) {
    return (
      <div className="zorevi-chat-container">
        <div role="status" className="zorevi-chat-main" style={{ padding: 32 }}>
          {chatError || 'Select a booking to open its real-time conversation.'}
        </div>
      </div>
    );
  }

  const sendMessageText = async (message) => {
    if (!message.trim() || isSessionClosed) return false;
    try {
      const { data } = await apiClient.post(
        `/bookings/${encodeURIComponent(activeReference)}/chat/messages`,
        { message: message.trim() }
      );
      shouldScrollToBottomRef.current = true;
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, mapServerMessage(data)];
      });
      setChatError('');
      return true;
    } catch (error) {
      setChatError(error.message || 'Could not send the message.');
      return false;
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (await sendMessageText(inputText)) setInputText('');
  };

  const handleShareMeetingPoint = () => {
    if (isSessionClosed) return;
    const hub = REAL_FASHION_HUBS.find(
      (item) => item.id === currentBooking.hubKey || item.googlePlaceId === currentBooking.hubKey
    );
    const venueName = currentBooking.meetingLocation || currentBooking.location?.mallName || hub?.name;
    const address = currentBooking.meetingAddress || currentBooking.location?.address || hub?.address;
    const meetingPoint = currentBooking.meetingPoint || currentBooking.location?.meetingPoint;
    if (!venueName && !address && !hub) {
      addToast('This booking does not have a meeting location to share.', 'error');
      return;
    }
    const message = [
      `Meeting location: ${venueName || address}`,
      address && `Address: ${address}`,
      meetingPoint && `Meeting point: ${meetingPoint}`,
      `Google Maps: ${getBookingGoogleMapsUrl(currentBooking)}`,
    ].filter(Boolean).join('\n');
    void sendMessageText(message);
  };

  const handleMarkArrival = () => {
    if (isSessionClosed) return;
    const venue = currentBooking.location?.mallName || currentBooking.meetingLocation || 'the meeting point';
    void sendMessageText(`I have arrived at ${venue}.`).then((sent) => {
      if (sent) setHasArrived(true);
    });
  };

  const handleSupportSubmit = async () => {
    if (!supportDescription.trim()) {
      addToast('Describe the issue before submitting.', 'error');
      return;
    }
    setSubmittingSupport(true);
    try {
      await apiClient.post('/customer/support-tickets', {
        bookingReference: activeReference,
        category: supportCategory,
        description: supportDescription.trim(),
      });
      setSupportDescription('');
      setIsSupportModalOpen(false);
      addToast('Support ticket submitted with full booking context.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not submit support ticket.', 'error');
    } finally {
      setSubmittingSupport(false);
    }
  };

  const confirmedLocation = currentBooking.meetingLocation || currentBooking.location?.mallName;
  const confirmedPoint = currentBooking.meetingPoint || currentBooking.location?.meetingPoint;

  return (
    <div className="zorevi-chat-container">
      {/* Sidebar Conversations */}
      <div className="zorevi-chat-sidebar">
        <div className="zorevi-chat-sidebar__header">
          <h3 className="zorevi-chat-sidebar__title">Booking Conversations</h3>
          <span className="zorevi-chat-sidebar__badge">
            {streamConnected ? 'Live Stream' : 'Synced'}
          </span>
        </div>

        <div className="zorevi-chat-convos-list">
          {userBookings.map((b) => {
            const ref = b.bookingReference || b.id;
            const isSelected = ref === activeReference;
            const otherName = isCustomer ? b.designerName : b.customerName;
            const otherAvatar = isCustomer ? b.designerAvatar : b.customerAvatar;
            const otherUserId = isCustomer ? b.designerId : b.customerId;
            const closed = ['completed', 'cancelled', 'rejected'].includes(normalizeBookingStatusKey(b.status));

            return (
              <Link
                key={ref}
                to={`/${role}/bookings/${ref}/messages`}
                className={`zorevi-chat-convo-item ${isSelected ? 'active' : ''}`}
              >
                <GlobalProfileImage
                  userId={otherUserId}
                  fallbackImage={otherAvatar || (isCustomer ? '/images/aarohi-portrait.png' : '/images/customer-praveen.png')}
                  alt={otherName}
                  className="zorevi-chat-convo-avatar"
                />
                <div className="zorevi-chat-convo-info">
                  <div className="zorevi-chat-convo-top">
                    <strong>{otherName}</strong>
                    <span className={`zorevi-chat-status-pill ${closed ? 'closed' : 'active'}`}>
                      {closed ? b.status : 'Active'}
                    </span>
                  </div>
                  <span className="zorevi-chat-convo-service">{b.service || b.serviceName}</span>
                  <small className="zorevi-chat-convo-date">
                    {b.date} • {formatTime(b.startTime || b.time)}
                  </small>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="zorevi-chat-main">
        <div className="zorevi-chat-header">
          <div className="zorevi-chat-header__partner">
            <Link to={`/${role}/bookings/${activeReference}`} className="zorevi-chat-back-btn" title="Back to Booking Details">
              <ChevronLeft size={20} />
            </Link>
            <div className="zorevi-chat-header__avatar-wrap">
              <GlobalProfileImage
                userId={partnerUserId}
                fallbackImage={partnerAvatar || (isCustomer ? '/images/aarohi-portrait.png' : '/images/customer-praveen.png')}
                alt={partnerName}
                className="zorevi-chat-header__avatar"
              />
              <span className="zorevi-chat-online-dot" />
            </div>
            <div>
              <div className="zorevi-chat-header__name-row">
                <h4>{partnerName}</h4>
                <CheckCircle2 size={16} color="#10B981" />
              </div>
              <span className="zorevi-chat-header__role">
                {isCustomer ? 'Personal Fashion Stylist' : 'Customer'} • {currentBooking.status} ({currentBooking.paymentStatus || 'Unpaid'})
              </span>
            </div>
          </div>

          <div className="zorevi-chat-header__actions">
            <button
              type="button"
              className="zorevi-chat-action-btn"
              title="Contact Booking Support"
              onClick={() => setIsSupportModalOpen(true)}
            >
              <HelpCircle size={18} />
            </button>
          </div>
        </div>

        {/* Accurate Booking & Appointment Status Strip */}
        <div className="zorevi-chat-summary-strip">
          <div className="zorevi-chat-summary-pill">
            <Calendar size={15} color="#7C3AED" />
            <span>
              #{activeReference} • {currentBooking.service || currentBooking.serviceName} • {formatDate(currentBooking.date || currentBooking.scheduledDate)} at {formatTime(currentBooking.startTime || currentBooking.time)}
            </span>
          </div>

          {!isSessionClosed ? (
            <div className="zorevi-chat-countdown-pill">
              <Clock size={14} />
              <span>{streamConnected ? 'Real-Time Connected' : 'Synchronized History'}</span>
            </div>
          ) : (
            <div className="zorevi-chat-closed-pill">
              <Lock size={14} />
              <span>{currentBooking.status} (History Read-Only)</span>
            </div>
          )}
        </div>

        {/* Confirmed Meeting Venue Bar */}
        {confirmedLocation && (
          <div className="zorevi-chat-location-quickbar">
            <div className="zorevi-chat-location-quickbar__info">
              <MapPin size={16} color="#7C3AED" />
              <span>
                Confirmed Venue: <strong>{confirmedLocation}</strong>
                {confirmedPoint ? ` — ${confirmedPoint}` : ''}
                {currentBooking.meetingAddress ? ` (${currentBooking.meetingAddress})` : ''}
              </span>
            </div>
            {!isSessionClosed && (
              <div className="zorevi-chat-location-quickbar__actions">
                <button type="button" className="zorevi-chat-pill-btn" onClick={handleShareMeetingPoint}>
                  <Navigation size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Share Meeting Point
                </button>
                {!hasArrived && (
                  <button
                    type="button"
                    className="zorevi-chat-pill-btn zorevi-chat-pill-btn--primary"
                    onClick={handleMarkArrival}
                  >
                    I have Arrived
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Messages Stream with Send / Delivered / Read Ticks */}
        <div className="zorevi-chat-stream" ref={messageStreamRef}>
          {chatError && (
            <p role="alert" className="zorevi-chat-system-msg">
              <AlertCircle size={14} /> {chatError}
            </p>
          )}
          {messages.length === 0 && !chatError && (
            <div className="zorevi-chat-system-msg">
              <span>No messages yet for Booking #{activeReference}. Coordinate your meeting point here.</span>
            </div>
          )}
          {messages.map((msg) => {
            const isMe = msg.senderId === user?.id;
            const messageText = String(msg.text || '');
            const mapsLinkMatch = messageText.match(/(?:^|\n)Google Maps: (https:\/\/www\.google\.com\/maps\/\S+)/);
            const visibleMessageText = mapsLinkMatch
              ? messageText.slice(0, mapsLinkMatch.index).trim()
              : messageText;

            return (
              <div
                key={msg.id}
                className={`zorevi-chat-msg-row ${isMe ? 'zorevi-chat-msg-row--me' : 'zorevi-chat-msg-row--partner'}`}
              >
                <div className="zorevi-chat-bubble">
                  <p style={{ whiteSpace: 'pre-line' }}>{visibleMessageText}</p>
                  {mapsLinkMatch && (
                    <a
                      className="zorevi-chat-map-link"
                      href={mapsLinkMatch[1]}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open exact location in Google Maps
                    </a>
                  )}
                  <span className="zorevi-chat-meta-row">
                    <span className="zorevi-chat-time">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMe && (
                      <span
                        className={`zorevi-chat-tick ${msg.readAt ? 'is-read' : msg.deliveredAt ? 'is-delivered' : 'is-sent'}`}
                        title={msg.readAt ? `Read at ${new Date(msg.readAt).toLocaleTimeString()}` : msg.deliveredAt ? 'Delivered' : 'Sent'}
                        aria-label={msg.readAt ? 'Read' : msg.deliveredAt ? 'Delivered' : 'Sent'}
                      >
                        {msg.readAt ? <CheckCheck size={14} /> : msg.deliveredAt ? <CheckCheck size={14} /> : <Check size={14} />}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Closed notice or composer */}
        {isSessionClosed ? (
          <div className="zorevi-chat-closed-footer">
            <Lock size={18} />
            <div>
              <strong>Conversation is Read-Only ({currentBooking.status})</strong>
              <p>
                Message history remains saved for your records. Need help?{' '}
                <button type="button" className="inline-link" onClick={() => setIsSupportModalOpen(true)}>
                  Contact Support
                </button>
              </p>
            </div>
          </div>
        ) : (
          <form className="zorevi-chat-composer" onSubmit={handleSend}>
            <button
              type="button"
              className="zorevi-chat-tool-btn"
              title="Share Confirmed Venue Pin"
              onClick={handleShareMeetingPoint}
            >
              <MapPin size={20} />
            </button>
            <input
              type="text"
              className="zorevi-chat-input"
              placeholder={`Message ${partnerName}...`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="submit"
              className="zorevi-chat-send-btn"
              disabled={!inputText.trim()}
              title="Send Message"
            >
              <Send size={18} />
            </button>
          </form>
        )}
      </div>

      {/* Support Modal */}
      {isSupportModalOpen && (
        <div className="zorevi-modal-overlay" onClick={() => setIsSupportModalOpen(false)}>
          <div className="zorevi-modal-content" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="zorevi-modal-header">
              <h3>Contact Booking Support</h3>
              <button type="button" className="zorevi-modal-close" onClick={() => setIsSupportModalOpen(false)}>✕</button>
            </div>
            <div className="zorevi-modal-body">
              <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '16px' }}>
                Submit an issue for Booking #{activeReference} ({confirmedLocation || 'Venue'}).
              </p>
              <div className="zorevi-form-group">
                <label className="zorevi-form-label" htmlFor="chat-support-cat">Issue Category</label>
                <select
                  id="chat-support-cat"
                  className="zorevi-input"
                  value={supportCategory}
                  onChange={(e) => setSupportCategory(e.target.value)}
                >
                  <option value="Meeting Point Discrepancy">Meeting Point Discrepancy</option>
                  <option value="Stylist / Customer Late or No Show">Stylist / Customer Late or No Show</option>
                  <option value="Cancellation / Refund Review">Cancellation / Refund Review</option>
                  <option value="Billing / Payment Question">Billing / Payment Question</option>
                </select>
              </div>
              <div className="zorevi-form-group" style={{ marginTop: '12px' }}>
                <label className="zorevi-form-label" htmlFor="chat-support-desc">Message Support</label>
                <textarea
                  id="chat-support-desc"
                  className="zorevi-textarea"
                  rows="3"
                  placeholder="Describe the issue..."
                  value={supportDescription}
                  onChange={(e) => setSupportDescription(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '18px' }}>
                <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setIsSupportModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="zorevi-btn zorevi-btn--primary" disabled={submittingSupport} onClick={handleSupportSubmit}>
                  {submittingSupport ? 'Submitting…' : 'Submit Ticket'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
