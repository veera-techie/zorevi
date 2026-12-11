import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, Clock, Copy, MapPin, Sparkles, Tag } from 'lucide-react';
import Modal from '../common/Modal';
import ImageWithFallback from '../common/ImageWithFallback';
import { useApp } from '../../context/AppContext';

export default function OfferDetailsModal({ offer, isOpen, onClose }) {
  const { addToast } = useApp();
  const [copied, setCopied] = useState(false);

  if (!offer) return null;

  const handleCopyCoupon = async () => {
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopied(true);
      addToast(`Coupon code ${offer.couponCode} copied to clipboard!`, 'success');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      addToast(`Use code: ${offer.couponCode}`, 'info');
    }
  };

  const validDateLabel = offer.validUntil
    ? new Date(`${offer.validUntil}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : 'Limited time';

  const typeLabel = offer.partnerType === 'SHOPPING_MALL'
    ? 'Shopping Mall Partner'
    : offer.partnerType === 'RETAIL_STORE'
      ? 'Retail Store Partner'
      : 'Fashion Brand Partner';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`${offer.partnerName} — Exclusive Partner Offer`} maxWidth="640px">
      <div className="zorevi-offer-modal">
        <div className="zorevi-offer-modal__hero">
          <div className="zorevi-offer-modal__copy">
            <span className="zorevi-offer-modal__type">
              <Sparkles size={13} /> {typeLabel}
            </span>
            <h3>{offer.offerHeadline}</h3>
            <div className="zorevi-offer-modal__meta">
              {offer.stylistAvailable && (
                <span>
                  <Clock size={14} /> Personal Stylist: {offer.stylistTimings || 'Available'}
                </span>
              )}
              <span>
                <MapPin size={14} /> {offer.hubName ? `${offer.hubName}, ${offer.city}` : offer.city}
              </span>
              <span>
                <Calendar size={14} /> Valid until {validDateLabel}
              </span>
            </div>
          </div>
          {offer.imagePath && (
            <ImageWithFallback
              src={offer.imagePath}
              alt={offer.partnerName}
              className="zorevi-offer-modal__img"
              fallbackType="mall"
            />
          )}
        </div>

        {offer.offerDescription && (
          <p className="zorevi-offer-modal__desc">{offer.offerDescription}</p>
        )}

        {Array.isArray(offer.applicableBrands) && offer.applicableBrands.length > 0 && (
          <div className="zorevi-offer-modal__brands">
            <span className="zorevi-offer-modal__label">Participating Collections &amp; Brands</span>
            <div className="zorevi-offer-modal__brand-chips">
              {offer.applicableBrands.map((brand) => (
                <span key={brand}>{brand}</span>
              ))}
            </div>
          </div>
        )}

        {offer.couponCode && (
          <div className="zorevi-offer-modal__coupon-box">
            <div>
              <small>Exclusive Zorevi Coupon Code</small>
              <strong>{offer.couponCode}</strong>
            </div>
            <button
              type="button"
              className="zorevi-btn zorevi-btn--outline zorevi-btn--sm"
              onClick={handleCopyCoupon}
            >
              {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy Coupon</>}
            </button>
          </div>
        )}

        <div className="zorevi-offer-modal__actions">
          {offer.hubId && (
            <Link
              to={`/explore/fashion-hubs/${offer.hubId}`}
              onClick={onClose}
              className="zorevi-btn zorevi-btn--outline"
            >
              <MapPin size={15} /> Explore {offer.hubName || 'Destination'}
            </Link>
          )}
          <Link
            to={`/personal-stylists?city=${encodeURIComponent(offer.city || '')}&offer=${encodeURIComponent(offer.id)}`}
            onClick={onClose}
            className="zorevi-btn zorevi-btn--primary"
          >
            <Tag size={15} /> Book Personal Stylist with Offer
          </Link>
        </div>
      </div>
    </Modal>
  );
}
