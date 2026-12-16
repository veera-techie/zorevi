import { Link } from 'react-router-dom';
import { Heart, Star, MapPin, CheckCircle2, Check, Briefcase, Shirt, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import GlobalProfileImage from '../common/GlobalProfileImage';
import SocialProfileLinks from '../common/SocialProfileLinks';
import { resolveStylistImage } from '../../utils/stylistImage';
import './Cards.css';

function getSpecializationIcon(title) {
  const t = (title || '').toLowerCase();
  if (t.includes('men') || t.includes('formal') || t.includes('casual')) {
    return <Shirt size={14} className="dash-icon" />;
  }
  return (
    <svg className="dash-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2l6 4 6-4" />
      <path d="M12 6v3" />
      <path d="M4 14l3-5h10l3 5-3 8H7l-3-8z" />
    </svg>
  );
}

export default function DesignerCard({
  designer,
  onBook,
  showBookBtn = true,
  role = 'customer',
  variant = 'standard',
}) {
  const { isInWishlist, toggleWishlist, addToast } = useApp();
  const isSaved = isInWishlist('designer', designer.id);
  const savedProfileSocialAccounts = (() => {
    if (designer.id !== 'des-001') return {};
    try {
      const profile = JSON.parse(localStorage.getItem('zorevi-designer-profile') || '{}');
      return profile?.socialAccounts || {};
    } catch {
      return {};
    }
  })();
  const designerSlug = (designer.name || 'zorevi').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const socialAccounts = {
    ...(designer.socialAccounts || {
      instagram: `https://instagram.com/${designerSlug}`,
      youtube: `https://youtube.com/@${designerSlug}`,
    }),
    ...savedProfileSocialAccounts,
  };
  const locationParts = [designer.locality, designer.location || designer.city]
    .filter((value, index, values) => value && values.indexOf(value) === index);
  const distance = designer.distance || (designer.isLive ? '' : '2.4 km');
  const locationLabel = [locationParts.join(', '), distance].filter(Boolean).join(' • ') || 'Location not specified';
  const rawRating = Number(designer.rating || 0);
  const formattedRating = Number.isFinite(rawRating) ? Math.round(rawRating * 10) / 10 : 0;
  const startingPriceLabel = designer.startingPrice
    ? `₹${designer.startingPrice.toLocaleString('en-IN')}`
    : designer.isLive ? 'Price on request' : '₹499';

  const handleScrollTop = () => {
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  };

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const saved = await toggleWishlist('designer', designer.id, { name: designer.name, title: designer.title, city: designer.city || designer.location, avatar: designer.cardImage || resolveStylistImage(designer), rating: designer.rating, reviewCount: designer.reviewCount });
    if (!saved) return;
    addToast(
      isSaved ? `Removed ${designer.name} from wishlist` : `Saved ${designer.name} to wishlist`,
      'info'
    );
  };

  const profileUrl = role === 'customer'
    ? `/customer/personal-stylists/${designer.id}`
    : `/explore/personal-stylists/${designer.id}`;

  if (variant === 'dashboard') {
    return (
      <div className="zorevi-designer-card zorevi-designer-card--dashboard">
        <div className="zorevi-designer-card__img-wrap">
          <Link to={profileUrl} onClick={handleScrollTop} tabIndex={-1}>
            <GlobalProfileImage
              userId={designer.id}
              srcHint={designer.avatar || designer.image}
              fallbackImage={designer.cardImage || resolveStylistImage(designer)}
              alt={designer.name}
              className="zorevi-designer-card__img"
            />
          </Link>
          {designer.isVerified && (
            <span
              className="zorevi-designer-card__verified-badge"
              title="Verified Personal Stylist"
              aria-label="Verified Personal Stylist"
            >
              <Check size={13} strokeWidth={3} />
            </span>
          )}
        </div>

        <div className="zorevi-designer-card__dash-body">
          <Link to={profileUrl} onClick={handleScrollTop} className="zorevi-designer-card__dash-name">
            {designer.name}
          </Link>

          <div className="zorevi-designer-card__dash-details">
            <div className="zorevi-designer-card__dash-row">
              {getSpecializationIcon(designer.title)}
              <span>{designer.title}</span>
            </div>

            <div className="zorevi-designer-card__dash-row">
              <Briefcase size={14} className="dash-icon" />
              <span>{designer.experience || 'Experience not specified'}</span>
            </div>

            <div className="zorevi-designer-card__dash-row">
              <Star size={14} fill="#F59E0B" color="#F59E0B" className="dash-icon" />
              <span className="rating-text">
                <strong>{formattedRating}</strong> ({designer.reviewCount} reviews)
              </span>
            </div>

            <div className="zorevi-designer-card__dash-row">
              <MapPin size={14} className="dash-icon" />
              <span>{locationLabel}</span>
            </div>
          </div>

          <div className="zorevi-designer-card__social-row">
            <span className="zorevi-designer-card__social-label">Social</span>
            <SocialProfileLinks accounts={socialAccounts} owner={designer.name} />
          </div>

          <div className="zorevi-designer-card__dash-price">
            Starting at <strong>{startingPriceLabel}</strong>
          </div>

          <Link to={profileUrl} onClick={handleScrollTop} className="zorevi-btn zorevi-btn--dash-view">
            <span>View Profile</span>
            <Sparkles size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const formattedReviews = designer.reviewCount
    ? (designer.reviewCount >= 1000 ? `${(designer.reviewCount / 1000).toFixed(1)}k` : `${designer.reviewCount}`)
    : '0';

  return (
    <div className="zorevi-designer-card">
      <div className="zorevi-designer-card__img-wrap">
        <Link to={profileUrl} onClick={handleScrollTop}>
          <GlobalProfileImage
            userId={designer.id}
            srcHint={designer.avatar || designer.image}
            fallbackImage={designer.cardImage || resolveStylistImage(designer)}
            alt={designer.name}
            className="zorevi-designer-card__img"
          />
        </Link>
        {designer.isVerified && (
          <span
            className="zorevi-designer-card__verified-badge zorevi-designer-card__verified-badge--with-wishlist"
            title="Verified Personal Stylist"
            aria-label="Verified Personal Stylist"
          >
            <Check size={13} strokeWidth={3} />
          </span>
        )}
        <button
          type="button"
          className={`zorevi-designer-card__wishlist-btn ${isSaved ? 'active' : ''}`}
          onClick={handleWishlistClick}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart size={16} fill={isSaved ? '#EC4899' : 'none'} color={isSaved ? '#EC4899' : '#6B7280'} />
        </button>
      </div>

      <div className="zorevi-designer-card__body">
        <div className="zorevi-designer-card__header">
          <div className="zorevi-designer-card__name-row">
            <Link to={profileUrl} onClick={handleScrollTop} className="zorevi-designer-card__name">
              {designer.name}
            </Link>
            {designer.isVerified && (
              <CheckCircle2 size={15} className="zorevi-designer-card__verified-icon" title="Verified Personal Stylist" />
            )}
          </div>

          <div className="zorevi-designer-card__rating-row" title={`${formattedRating} rating (${formattedReviews} reviews)`}>
            <div className="zorevi-designer-card__stars">
              <Star size={12} fill="#F59E0B" color="#F59E0B" />
              <span>{formattedRating}</span>
            </div>
            <span className="zorevi-designer-card__reviews">({formattedReviews})</span>
          </div>
        </div>

        <div className="zorevi-designer-card__role">
          {designer.title}
        </div>

        <p className="zorevi-designer-card__bio">
          {designer.bio || `${designer.brandName || designer.name} • Personalized styling and occasion wardrobe curation.`}
        </p>

        <div className="zorevi-designer-card__meta-grid">
          <div className="zorevi-designer-card__location-row">
            <MapPin size={13} color="#7C3AED" />
            <span>
              {locationLabel}
            </span>
          </div>
          <div className="zorevi-designer-card__location-row">
            <Briefcase size={13} color="#7C3AED" />
            <span>
              {designer.experience}
              {designer.completedBookings ? ` • ${designer.completedBookings}+ sessions` : ''}
            </span>
          </div>
        </div>

        <div className="zorevi-designer-card__tags">
          {designer.specializations?.slice(0, 3).map((spec) => (
            <span key={spec} className="zorevi-designer-card__tag">
              {spec}
            </span>
          ))}
        </div>

        <div className="zorevi-designer-card__social-row">
          <span className="zorevi-designer-card__social-label">Social</span>
          <SocialProfileLinks accounts={socialAccounts} owner={designer.name} />
        </div>

        <div className="zorevi-designer-card__footer">
          <div className="zorevi-designer-card__price-box">
            <span className="zorevi-designer-card__price">{startingPriceLabel}</span>
            {!(designer.isLive && !designer.startingPrice) && (
              <span className="zorevi-designer-card__price-sub">/ 2 hrs</span>
            )}
          </div>

          <div className="zorevi-designer-card__actions">
            <Link to={profileUrl} onClick={handleScrollTop} className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">
              Profile
            </Link>
            {showBookBtn && (
              <button
                type="button"
                className="zorevi-btn zorevi-btn--primary zorevi-btn--sm"
                onClick={() => onBook && onBook(designer)}
              >
                Book Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

