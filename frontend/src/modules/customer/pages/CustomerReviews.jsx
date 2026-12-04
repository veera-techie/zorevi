import { useEffect, useMemo, useState } from 'react';
import { Star, CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';

export default function CustomerReviews() {
  const [reviewsList, setReviewsList] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const { addToast, bookings } = useApp();
  const eligibleBookings = useMemo(() => (bookings || []).filter((b) => String(b.status || '').toLowerCase() === 'completed' && !reviewsList.some((r) => r.bookingReference === b.id)), [bookings, reviewsList]);

  useEffect(() => {
    let active = true;
    apiClient.get('/customer/reviews').then(({ data }) => { if (active && Array.isArray(data)) setReviewsList(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load reviews.', 'error'); });
    return () => { active = false; };
  }, [addToast]);
  useEffect(() => { if (!selectedBookingId && eligibleBookings.length) setSelectedBookingId(eligibleBookings[0].id); }, [eligibleBookings, selectedBookingId]);

  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      addToast('Please write a short review before submitting', 'error');
      return;
    }

    try {
      const { data } = await apiClient.post('/customer/reviews', { bookingReference: selectedBookingId, rating, comment: comment.trim() });
      setReviewsList((previous) => [data, ...previous]);
      setComment('');
      addToast('Thank you! Your review has been published.', 'success');
    } catch (error) { addToast(error.message || 'Could not publish the review.', 'error'); }
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
          My Reviews & Ratings
        </h1>
        <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
          Manage your feedback on styling sessions and share experiences with the Zorevi community.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px' }}>
        {/* Left Column: Eligible Review Form */}
        <div>
          <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '6px' }}>
              Write a Review for an Eligible Session
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: '20px' }}>
              Only verified completed sessions are eligible for public ratings.
            </p>

            <form onSubmit={handlePostReview}>
              <div className="zorevi-auth-field">
                <label>Completed Session</label>
                <select
                  className="zorevi-input"
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                >
                  {eligibleBookings.map((booking) => <option key={booking.id} value={booking.id}>#{booking.id} · {booking.service || 'Styling Session'} with {booking.designerName}</option>)}
                </select>
              </div>

              <div className="zorevi-auth-field">
                <label>Overall Rating</label>
                <div style={{ display: 'flex', gap: '8px', padding: '8px 0' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        transform: rating >= star ? 'scale(1.15)' : 'scale(1)',
                        transition: 'transform 0.15s ease',
                      }}
                    >
                      <Star
                        size={28}
                        fill={rating >= star ? '#F59E0B' : 'none'}
                        color={rating >= star ? '#F59E0B' : '#D1D5DB'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="zorevi-auth-field">
                <label>Your Review & Feedback</label>
                <textarea
                  className="zorevi-textarea"
                  rows="4"
                  placeholder="How was your styling consultation? Did you find great outfits at the mall? Share specifics..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>

              <button type="submit" disabled={!selectedBookingId} className="zorevi-btn zorevi-btn--primary zorevi-btn--full">
                Publish Verified Review <Send size={15} />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Previous Reviews */}
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '16px' }}>
            Previous Reviews ({reviewsList.length})
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {reviewsList.map((rev) => (
              <div
                key={rev.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: '20px',
                  border: '1px solid #F3F4F6',
                  padding: '20px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '0.95rem', color: '#1E1B4B' }}>{rev.designerName}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>Booking #{rev.bookingReference} · {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : ''}</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} size={14} fill="#F59E0B" color="#F59E0B" />
                    ))}
                  </div>
                </div>

                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: '1.5', margin: '8px 0 0', fontStyle: 'italic' }}>
                  "{rev.comment}"
                </p>

                {rev.designerResponse && (
                  <div style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '12px', background: '#FAF5FF', borderLeft: '3px solid #7C3AED' }}>
                    <strong style={{ fontSize: '0.78rem', color: '#7C3AED', display: 'block', marginBottom: '2px' }}>
                      Response from Stylist:
                    </strong>
                    <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: 0 }}>
                      {rev.designerResponse}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

