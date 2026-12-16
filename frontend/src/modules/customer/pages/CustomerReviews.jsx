import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Star, Send } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';

export default function CustomerReviews() {
  const [reviewsList, setReviewsList] = useState([]);
  const [websiteReviews, setWebsiteReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [websiteRating, setWebsiteRating] = useState(5);
  const [websiteComment, setWebsiteComment] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [selectedWebsiteBookingId, setSelectedWebsiteBookingId] = useState('');
  const [searchParams] = useSearchParams();
  const { addToast, bookings } = useApp();
  const paidCompletedBookings = useMemo(() => (bookings || []).filter((booking) => (
    String(booking.status || '').toLowerCase() === 'completed'
    && ['paid', 'fully paid', 'successful'].includes(String(booking.paymentStatus || '').toLowerCase())
  )), [bookings]);
  const eligibleBookings = useMemo(
    () => paidCompletedBookings.filter((booking) => !reviewsList.some((review) => review.bookingReference === booking.id)),
    [paidCompletedBookings, reviewsList]
  );
  const eligibleWebsiteBookings = useMemo(
    () => paidCompletedBookings.filter((booking) => !websiteReviews.some((review) => review.bookingReference === booking.id)),
    [paidCompletedBookings, websiteReviews]
  );

  useEffect(() => {
    let active = true;
    apiClient.get('/customer/reviews').then(({ data }) => { if (active && Array.isArray(data)) setReviewsList(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load reviews.', 'error'); });
    apiClient.get('/customer/website-reviews').then(({ data }) => { if (active && Array.isArray(data)) setWebsiteReviews(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load website reviews.', 'error'); });
    return () => { active = false; };
  }, [addToast]);
  useEffect(() => {
    const requestedBooking = searchParams.get('bookingReference');
    if (!eligibleBookings.some((booking) => booking.id === selectedBookingId)) {
      setSelectedBookingId(eligibleBookings.find((booking) => booking.id === requestedBooking)?.id || eligibleBookings[0]?.id || '');
    }
    if (!eligibleWebsiteBookings.some((booking) => booking.id === selectedWebsiteBookingId)) {
      setSelectedWebsiteBookingId(eligibleWebsiteBookings.find((booking) => booking.id === requestedBooking)?.id || eligibleWebsiteBookings[0]?.id || '');
    }
  }, [eligibleBookings, eligibleWebsiteBookings, searchParams, selectedBookingId, selectedWebsiteBookingId]);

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

  const handlePostWebsiteReview = async (e) => {
    e.preventDefault();
    if (!websiteComment.trim()) {
      addToast('Please write a short website review before submitting.', 'error');
      return;
    }
    try {
      const { data } = await apiClient.post('/customer/website-reviews', {
        bookingReference: selectedWebsiteBookingId,
        rating: websiteRating,
        comment: websiteComment.trim(),
      });
      setWebsiteReviews((previous) => [data, ...previous]);
      setWebsiteComment('');
      addToast('Website review submitted for admin approval.', 'success');
    } catch (error) { addToast(error.message || 'Could not publish the website review.', 'error'); }
  };

  const renderRatingSelector = (value, setValue, label) => (
    <div role="radiogroup" aria-label={label} style={{ display: 'flex', gap: '8px', padding: '8px 0' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          type="button"
          key={star}
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          onClick={() => setValue(star)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          <Star size={28} fill={value >= star ? '#F59E0B' : 'none'} color={value >= star ? '#F59E0B' : '#D1D5DB'} />
        </button>
      ))}
    </div>
  );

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
              Personal stylist reviews require a completed session and fully paid booking.
            </p>

            <form onSubmit={handlePostReview}>
              <div className="zorevi-auth-field">
                <label>Completed Session</label>
                <select
                  className="zorevi-input"
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  disabled={!eligibleBookings.length}
                >
                  {eligibleBookings.map((booking) => <option key={booking.id} value={booking.id}>#{booking.id} · {booking.service || 'Styling Session'} with {booking.designerName}</option>)}
                </select>
                {!eligibleBookings.length && <small>Only completed, fully paid sessions without a personal stylist review can be reviewed.</small>}
              </div>

              <div className="zorevi-auth-field">
                <label>Overall Rating</label>
                {renderRatingSelector(rating, setRating, 'Personal stylist rating')}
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
          <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginTop: '18px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '6px' }}>
              Review the Zorevi website
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: '20px' }}>
              Your feedback will appear on the home page after admin approval.
            </p>
            <form onSubmit={handlePostWebsiteReview}>
              <div className="zorevi-auth-field">
                <label>Completed, fully paid session</label>
                <select
                  className="zorevi-input"
                  value={selectedWebsiteBookingId}
                  onChange={(e) => setSelectedWebsiteBookingId(e.target.value)}
                  disabled={!eligibleWebsiteBookings.length}
                >
                  {eligibleWebsiteBookings.map((booking) => <option key={booking.id} value={booking.id}>#{booking.id} · with {booking.designerName}</option>)}
                </select>
                {!eligibleWebsiteBookings.length && <small>All eligible sessions have a website review, or your balance is still due.</small>}
              </div>
              <div className="zorevi-auth-field">
                <label>Website Rating</label>
                {renderRatingSelector(websiteRating, setWebsiteRating, 'Website rating')}
              </div>
              <div className="zorevi-auth-field">
                <label>Your Website Feedback</label>
                <textarea className="zorevi-textarea" rows="4" maxLength={4000} value={websiteComment} onChange={(e) => setWebsiteComment(e.target.value)} placeholder="How was it finding and booking a personal stylist on Zorevi?" required />
              </div>
              <button type="submit" disabled={!selectedWebsiteBookingId} className="zorevi-btn zorevi-btn--primary zorevi-btn--full">
                Submit Website Review <Send size={15} />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Previous Reviews */}
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '16px' }}>
            Personal Stylist Reviews ({reviewsList.length})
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

                {(rev.personalStylistResponse || rev.designerResponse) && (
                  <div style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '12px', background: '#FAF5FF', borderLeft: '3px solid #7C3AED' }}>
                    <strong style={{ fontSize: '0.78rem', color: '#7C3AED', display: 'block', marginBottom: '2px' }}>
                      Response from Stylist:
                    </strong>
                    <p style={{ fontSize: '0.8rem', color: '#4B5563', margin: 0 }}>
                      {rev.personalStylistResponse || rev.designerResponse}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#1E1B4B', margin: '28px 0 16px' }}>
            Website Reviews ({websiteReviews.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {websiteReviews.map((review) => (
              <div key={review.id} style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #F3F4F6', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                  <strong style={{ color: '#1E1B4B' }}>Zorevi website · {review.status}</strong>
                  <span style={{ color: '#F59E0B' }}>{'★'.repeat(review.rating)}</span>
                </div>
                <p style={{ color: '#374151', margin: '8px 0' }}>{review.comment}</p>
                <small style={{ color: '#6B7280' }}>Booking #{review.bookingReference} · {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

