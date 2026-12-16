import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Heart, MapPin, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import CustomerAccessDialog from '../common/CustomerAccessDialog';
import GlobalProfileImage from '../common/GlobalProfileImage';
import { resolveStylistImage } from '../../utils/stylistImage';

export default function PublicDesignerCard({ designer, role = 'public' }) {
  const { isCustomer } = useAuth();
  const { isInWishlist, toggleWishlist, addToast } = useApp();
  const [dialogIntent, setDialogIntent] = useState('details');
  const [dialogOpen, setDialogOpen] = useState(false);

  const isSaved = isCustomer && isInWishlist('designer', designer.id);
  const profileUrl = role === 'customer' ? `/customer/personal-stylists/${designer.id}` : `/personal-stylists/${designer.id}`;
  const isAvailable = designer.available !== false;
  const specialties = Array.isArray(designer.specializations) ? designer.specializations : [];
  const meetingLocations = Array.isArray(designer.meetingLocations) && designer.meetingLocations.length
    ? designer.meetingLocations
    : ['Shopping Malls', 'Partner Brand Stores'];
  const meetingSummary = meetingLocations.length > 1
    ? `${meetingLocations[0]} + ${meetingLocations.length - 1} more`
    : meetingLocations[0];

  const durationLabel = designer.sessionDurationLabel || '2 Hours';
  const ratingValue = Number(designer.rating || 0);
  const reviewCount = Number(designer.reviewCount || 0);

  const handleViewProfile = (event) => {
    if (!isCustomer) {
      event.preventDefault();
      setDialogIntent('details');
      setDialogOpen(true);
      return;
    }

    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  };

  const handleFavorite = async () => {
    if (!isCustomer) {
      setDialogIntent('favorite');
      setDialogOpen(true);
      return;
    }
    const saved = await toggleWishlist('designer', designer.id, {
      name: designer.name,
      title: designer.title,
      city: designer.city || designer.location,
      avatar: designer.cardImage || resolveStylistImage(designer),
      rating: designer.rating,
      reviewCount: designer.reviewCount,
    });
    if (!saved) return;
    addToast(isSaved ? `Removed ${designer.name} from wishlist` : `Saved ${designer.name} to wishlist`, 'info');
  };

  return (
    <>
      <article className="public-designer-card">
        <div className="public-designer-card__image-wrap">
          <Link to={profileUrl} onClick={handleViewProfile} aria-label={`View ${designer.name}'s personal stylist profile`}>
            <GlobalProfileImage
              userId={designer.id}
              srcHint={designer.avatar || designer.image}
              fallbackImage={designer.cardImage || resolveStylistImage(designer)}
              className="public-designer-card__image"
              alt={`${designer.name}, Personal Stylist`}
            />
          </Link>
          <span className="public-designer-card__verified">
            <CheckCircle2 size={13} /> Verified
          </span>
          <button
            type="button"
            className={`public-designer-card__favorite ${isSaved ? 'is-saved' : ''}`}
            onClick={handleFavorite}
            aria-label={isSaved ? `Remove ${designer.name} from wishlist` : `Save ${designer.name} to wishlist`}
            aria-pressed={isSaved}
          >
            <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="public-designer-card__content">
          <div className="public-designer-card__title-row">
            <h3>
              <Link to={profileUrl} onClick={handleViewProfile}>{designer.name}</Link>
            </h3>
          </div>

          <p className="public-designer-card__role">
            {designer.title || 'Personal Stylist'} &middot; {designer.location || designer.city || 'India'}
          </p>

          <div className="public-designer-card__rating-line">
            <Star size={14} fill="#F59E0B" color="#F59E0B" />
            <strong>{ratingValue > 0 ? ratingValue.toFixed(1) : 'New'}</strong>
            {reviewCount > 0 && (
              <span>({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})</span>
            )}
          </div>

          <div className="public-designer-card__detail-line">
            <strong>Style:</strong>{' '}
            <span>{specialties.length ? specialties.slice(0, 3).join(', ') : 'Personal & occasion wear'}</span>
          </div>

          <div className="public-designer-card__detail-line">
            <MapPin size={13} className="public-designer-card__pin" />
            <span>
              <strong>At:</strong> {meetingSummary}
            </span>
          </div>

          <div className="public-designer-card__session-box">
            <div className="public-designer-card__session-price">
              <span>
                <Calendar size={13} /> Session:
              </span>
              <strong>
                {designer.startingPrice ? `₹${Number(designer.startingPrice).toLocaleString('en-IN')}` : 'On Request'}
                {designer.startingPrice ? <small> / {durationLabel}</small> : null}
              </strong>
            </div>
            <span className={`public-designer-card__avail ${isAvailable ? 'is-available' : 'is-unavailable'}`}>
              {isAvailable ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <div className="public-designer-card__actions">
            <Link
              to={profileUrl}
              onClick={handleViewProfile}
              className="zorevi-btn zorevi-btn--primary public-book-button"
              aria-label={`View ${designer.name}'s profile and booking options`}
            >
              View Profile &amp; Book
            </Link>
          </div>
        </div>
      </article>

      <CustomerAccessDialog
        designer={designer}
        intent={dialogIntent}
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
