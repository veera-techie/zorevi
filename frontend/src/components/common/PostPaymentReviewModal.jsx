import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import Modal from './Modal';
import apiClient from '../../services/apiClient';
import { useApp } from '../../context/AppContext';

export default function PostPaymentReviewModal({ booking, isOpen, onClose }) {
  const { addToast } = useApp();
  const [step, setStep] = useState('designer');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitReview = async (event) => {
    event.preventDefault();
    if (!comment.trim()) {
      addToast('Please add a few words before submitting your review.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const websiteReview = step === 'website';
      await apiClient.post(websiteReview ? '/customer/website-reviews' : '/customer/reviews', {
        bookingReference: booking.id,
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setRating(5);
      if (websiteReview) {
        setStep('done');
        addToast('Both reviews have been submitted. Thank you!', 'success');
      } else {
        setStep('website');
        addToast('Personal stylist review submitted. Next, share feedback about Zorevi.', 'success');
      }
    } catch (error) {
      addToast(error.message || 'Could not submit your review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const title = step === 'designer'
    ? `Review ${booking?.designerName || 'your personal stylist'}`
    : step === 'website' ? 'Review your Zorevi experience' : 'Thank you for sharing';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="520px">
      {step === 'done' ? (
        <div style={{ textAlign: 'center', padding: '12px 8px 20px' }}>
          <CheckCircle2 size={48} color="#059669" style={{ marginBottom: 12 }} />
          <h3 style={{ margin: '0 0 8px', color: '#1E1B4B' }}>Your feedback helps us do better</h3>
          <p style={{ color: '#6B7280', margin: '0 0 22px' }}>
            Your personal stylist review is attached to {booking?.designerName || 'the personal stylist'}, and your website review is waiting for admin approval before appearing publicly.
          </p>
          <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={onClose}>Back to my bookings</button>
        </div>
      ) : (
        <form onSubmit={submitReview} style={{ padding: '4px 2px 8px' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            {['designer', 'website'].map((reviewStep, index) => (
              <span
                key={reviewStep}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '8px',
                  borderRadius: 999,
                  background: step === reviewStep ? '#F3E8FF' : '#F9FAFB',
                  color: step === reviewStep ? '#6D28D9' : '#9CA3AF',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                {index + 1}. {reviewStep === 'designer' ? 'Personal Stylist' : 'Website'}
              </span>
            ))}
          </div>
          <p style={{ color: '#6B7280', fontSize: '0.88rem', margin: '0 0 14px' }}>
            {step === 'designer'
              ? `How was your completed styling session with ${booking?.designerName || 'your personal stylist'}?`
              : 'How was your experience using Zorevi to find and work with a personal stylist?'}
          </p>
          <div role="radiogroup" aria-label="Rating" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                role="radio"
                aria-checked={rating === value}
                aria-label={`${value} star${value === 1 ? '' : 's'}`}
                onClick={() => setRating(value)}
                style={{ background: 'none', border: 0, padding: 2, cursor: 'pointer' }}
              >
                <Star size={30} fill={rating >= value ? '#F59E0B' : 'none'} color={rating >= value ? '#F59E0B' : '#D1D5DB'} />
              </button>
            ))}
          </div>
          <label htmlFor="post-payment-review" style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem', color: '#374151', marginBottom: 7 }}>
            Your feedback
          </label>
          <textarea
            id="post-payment-review"
            className="zorevi-textarea"
            rows={4}
            maxLength={4000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Tell us what went well and what could be better…"
            required
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 16 }}>
            <button type="button" className="zorevi-btn zorevi-btn--ghost" onClick={onClose}>Do this later</button>
            <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={submitting || !comment.trim()}>
              {submitting ? 'Submitting…' : step === 'designer' ? 'Submit & continue' : 'Submit website review'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
