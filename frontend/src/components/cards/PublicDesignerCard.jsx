import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Heart, MapPin, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import CustomerAccessDialog from '../common/CustomerAccessDialog';
import ImageWithFallback from '../common/ImageWithFallback';
import SocialProfileLinks from '../common/SocialProfileLinks';
import { resolveStylistImage } from '../../utils/stylistImage';
import { mockDesigners } from '../../services/mockData';

export default function PublicDesignerCard({ designer, onBook }) {
  const { isCustomer } = useAuth();
  const { isInWishlist, toggleWishlist, addToast } = useApp();
  const [dialogIntent, setDialogIntent] = useState('details');
  const [dialogOpen, setDialogOpen] = useState(false);
  const isSaved = isCustomer && isInWishlist('designer', designer.id);
  const profileUrl = `/designers/${designer.id}`;
  const savedSocialAccounts = designer.socialAccounts || {};
  const hasSavedSocialUrl = Object.values(savedSocialAccounts).some((url) => typeof url === 'string' && url.trim());
  const matchingDesigner = mockDesigners.find((item) => item.name.toLowerCase() === designer.name.toLowerCase());
  const designerSlug = (designer.name || 'zorevi').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const socialAccounts = hasSavedSocialUrl
    ? savedSocialAccounts
    : designer.isLive ? {} : matchingDesigner?.socialAccounts || {
      instagram: `https://instagram.com/${designerSlug}`,
      youtube: `https://youtube.com/@${designerSlug}`,
    };

  const handleScrollTop = () => {
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  };

  const requestAccess = (intent) => {
    setDialogIntent(intent);
    setDialogOpen(true);
  };

  const handleFavorite = async () => {
    if (!isCustomer) {
      requestAccess('favorite');
      return;
    }
    const saved = await toggleWishlist('designer', designer.id, { name: designer.name, title: designer.title, city: designer.city || designer.location, avatar: designer.cardImage || resolveStylistImage(designer), rating: designer.rating, reviewCount: designer.reviewCount });
    if (!saved) return;
    addToast(isSaved ? `Removed ${designer.name} from favorites` : `Saved ${designer.name} to favorites`, 'info');
  };

  const handleBook = () => {
    if (!isCustomer) {
      requestAccess('booking');
      return;
    }
    onBook?.(designer);
  };

  return (
    <>
      <article className="public-designer-card">
        <div className="public-designer-card__image-wrap">
          <Link to={profileUrl} onClick={handleScrollTop} aria-label={`Preview ${designer.name}'s profile`}>
            <ImageWithFallback
              className="public-designer-card__image"
              src={designer.cardImage || resolveStylistImage(designer)}
              alt={`${designer.name}, personal stylist`}
              fallbackType="designer"
            />
          </Link>
          <span className="public-designer-card__verified"><CheckCircle2 size={13} /> {designer.isLive ? 'Verified personal stylist' : 'Sample profile'}</span>
          <button
            type="button"
            className={`public-designer-card__favorite ${isSaved ? 'is-saved' : ''}`}
            onClick={handleFavorite}
            aria-label={isSaved ? `Remove ${designer.name} from favorites` : `Save ${designer.name} to favorites`}
            aria-pressed={isSaved}
          >
            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <div className="public-designer-card__content">
          <div className="public-designer-card__title-row">
            <h3><Link to={profileUrl} onClick={handleScrollTop}>{designer.name}</Link></h3>
            <span className="public-designer-card__rating" title={designer.reviewCount ? `${designer.reviewCount} published reviews` : 'No reviews yet'}>
              <Star size={14} fill="currentColor" /> {designer.rating.toFixed(1)}
            </span>
          </div>
          <p className="public-designer-card__role">{designer.title}</p>
          <div className="public-designer-card__meta">
            <span><MapPin size={14} /> {[designer.area, designer.location].filter(Boolean).join(', ') || 'Location not specified'}</span>
            <span>{designer.experience || 'Experience not specified'}</span>
          </div>
          <div className="public-designer-card__tags" aria-label="Specializations">
            {designer.specializations.slice(0, 2).map((specialization) => (
              <span key={specialization}>{specialization}</span>
            ))}
          </div>
          <div className="public-designer-card__social-row">
            <span>Social</span>
            <SocialProfileLinks accounts={socialAccounts} owner={designer.name} />
          </div>
          <div className="public-designer-card__price">
            <span>{designer.isLive ? 'Starting price' : 'Sample starting price'}</span>
            <strong>
              {designer.startingPrice ? `₹${designer.startingPrice.toLocaleString('en-IN')}` : 'Price on request'}
              {!(designer.isLive && !designer.startingPrice) && <small> / 2 hours</small>}
            </strong>
          </div>
          <div className="public-designer-card__actions">
            <Link to={profileUrl} onClick={handleScrollTop} className="zorevi-btn zorevi-btn--outline">View details</Link>
            <button type="button" className="zorevi-btn zorevi-btn--primary public-book-button" onClick={handleBook}>Book now</button>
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
