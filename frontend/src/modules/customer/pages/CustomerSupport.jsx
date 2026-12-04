import { useEffect, useState } from 'react';
import { HelpCircle, Send, MessageSquare, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';

export default function CustomerSupport() {
  const [topic, setTopic] = useState('Booking Reschedule / Timing');
  const [bookingRef, setBookingRef] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useApp();

  useEffect(() => {
    let active = true;
    apiClient.get('/customer/support-tickets').then(({ data }) => { if (active && Array.isArray(data)) setTickets(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load support requests.', 'error'); });
    return () => { active = false; };
  }, [addToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      addToast('Please enter your query details', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/customer/support-tickets', { category: topic, bookingReference: bookingRef.trim() || null, description: message.trim() });
      setTickets((previous) => [data, ...previous]);
      addToast(`Support ticket ${data.id} created.`, 'success');
      setMessage('');
    } catch (error) { addToast(error.message || 'Could not submit the support request.', 'error'); }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto', width: '100%', paddingBottom: '60px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
          Customer Support
        </h1>
        <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
          Get help with your bookings, meeting points, stylist disputes, or refunds.
        </p>
      </div>

      <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '32px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
        <form onSubmit={handleSubmit}>
          <div className="zorevi-auth-field">
            <label>Issue Category</label>
            <select
              className="zorevi-input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option>Booking Reschedule / Timing</option>
              <option>Mall Meeting Point Assistance</option>
              <option>Stylist Late / Did not show</option>
              <option>Billing, Invoice & GST Query</option>
              <option>Refund Request</option>
              <option>Re-open Closed Booking Chat</option>
            </select>
          </div>

          <div className="zorevi-auth-field">
            <label>Related Booking ID (Optional)</label>
            <input
              type="text"
              className="zorevi-input"
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value)}
              placeholder="e.g. ZV-8402"
            />
          </div>

          <div className="zorevi-auth-field">
            <label>Describe Your Query or Situation *</label>
            <textarea
              className="zorevi-textarea"
              rows="5"
              placeholder="Please provide full details so our concierge team can resolve it immediately..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="zorevi-btn zorevi-btn--primary zorevi-btn--lg">
            {submitting ? 'Submitting…' : 'Submit Support Request'} <Send size={15} />
          </button>
        </form>

        <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #F3F4F6', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.82rem', color: '#6B7280' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Phone size={18} color="#7C3AED" />
            <span>Submit a support request and track its status below.</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={18} color="#10B981" />
            <span>Our team can review booking and payment details linked to your request.</span>
          </div>
        </div>
      </div>
      {tickets.length > 0 && <div style={{ marginTop: '24px', background: '#FFFFFF', borderRadius: '20px', border: '1px solid #F3F4F6', padding: '24px' }}>
        <h2 style={{ marginTop: 0 }}>My Support Requests</h2>
        {tickets.map((ticket) => <div key={ticket.id} style={{ padding: '12px 0', borderTop: '1px solid #F3F4F6' }}>
          <strong>{ticket.subject}</strong> <span>· {ticket.status}</span>
          <div style={{ color: '#6B7280', fontSize: '0.85rem' }}>{ticket.bookingReference ? `Booking ${ticket.bookingReference} · ` : ''}{new Date(ticket.createdAt).toLocaleString()}</div>
          <p>{ticket.description}</p>{ticket.adminNote && <p><strong>Team response:</strong> {ticket.adminNote}</p>}
        </div>)}
      </div>}
    </div>
  );
}

