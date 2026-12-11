import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Check, Clock, Copy, MapPin, Sparkles, Tag } from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import usePageMeta from '../../../hooks/usePageMeta';
import OfferDetailsModal from '../../../components/cards/OfferDetailsModal';
import ImageWithFallback from '../../../components/common/ImageWithFallback';
import { SkeletonCard } from '../../../components/common/MotionPrimitives';
import './PublicDiscovery.css';

export default function OffersPage() {
  usePageMeta({
    title: 'Exclusive Store Offers & Coupons',
    description: 'Browse active partner offers, stylist session discounts, and exclusive mall coupons on Zorevi.',
  });

  const { selectedCity, addToast } = useApp();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient.get('/catalog/offers')
      .then(({ data }) => {
        if (active && Array.isArray(data)) setOffers(data);
      })
      .catch((error) => {
        if (active) addToast(error.message || 'Could not load active offers.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [addToast]);

  const filteredOffers = useMemo(() => {
    return offers.filter((offer) => {
      if (cityFilter !== 'all' && offer.city?.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (typeFilter !== 'all' && offer.partnerType !== typeFilter) return false;
      return true;
    });
  }, [offers, cityFilter, typeFilter]);

  const handleCopy = async (offer) => {
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopiedId(offer.id);
      addToast(`Coupon ${offer.couponCode} copied!`, 'success');
      window.setTimeout(() => setCopiedId(''), 2500);
    } catch {
      addToast(`Use code ${offer.couponCode}`, 'info');
    }
  };

  return (
    <main className="discovery-page">
      <header className="discovery-page__header">
        <p className="discovery-eyebrow"><Tag size={13} /> EXCLUSIVE PARTNER PRIVILEGES</p>
        <h1>Store Offers &amp; Stylist Coupons</h1>
        <p>
          Unlock active brand discounts, free personal styling consultations, and mall shopping privileges when you book through Zorevi.
        </p>
      </header>

      <div className="discovery-chip-row" style={{ marginBottom: '22px' }}>
        {[
          { id: 'all', label: 'All Offers' },
          { id: 'FASHION_BRAND', label: 'Fashion Brands' },
          { id: 'SHOPPING_MALL', label: 'Shopping Malls' },
          { id: 'RETAIL_STORE', label: 'Retail Stores' },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={`discovery-chip ${typeFilter === chip.id ? 'is-active' : ''}`}
            onClick={() => setTypeFilter(chip.id)}
          >
            {chip.label}
          </button>
        ))}

        <button
          type="button"
          className={`discovery-chip ${cityFilter === selectedCity ? 'is-active' : ''}`}
          onClick={() => setCityFilter(cityFilter === selectedCity ? 'all' : selectedCity)}
        >
          Near {selectedCity}
        </button>
      </div>

      {loading ? (
        <div className="public-designer-grid">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} height={320} />)}
        </div>
      ) : filteredOffers.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filteredOffers.map((offer) => (
            <article
              key={offer.id}
              style={{
                background: '#ffffff',
                border: '1px solid #ede9fe',
                borderRadius: '22px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 8px 24px rgba(45, 24, 78, 0.05)',
              }}
            >
              <div style={{ position: 'relative', height: '185px', background: '#f5f0ff' }}>
                <ImageWithFallback
                  src={offer.imagePath}
                  alt={offer.partnerName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
                  fallbackType="mall"
                />
                <span style={{ position: 'absolute', top: 12, left: 12, padding: '4px 10px', borderRadius: '999px', background: 'rgba(255,255,255,0.95)', color: '#5b21b6', fontSize: '0.72rem', fontWeight: 750 }}>
                  {offer.brandLogoText || offer.partnerName}
                </span>
                {offer.freeStylistSession && (
                  <span style={{ position: 'absolute', top: 12, right: 12, padding: '4px 10px', borderRadius: '999px', background: '#7c3aed', color: '#ffffff', fontSize: '0.7rem', fontWeight: 700 }}>
                    Free Stylist Session
                  </span>
                )}
              </div>

              <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', flex: 1, gap: '10px' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#1e1b4b' }}>{offer.offerHeadline}</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem', color: '#6b7280' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} color="#7c3aed" /> {offer.hubName ? `${offer.hubName}, ${offer.city}` : offer.city}
                  </span>
                  {offer.stylistTimings && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} color="#7c3aed" /> {offer.stylistTimings}
                    </span>
                  )}
                </div>
                {offer.offerDescription && (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#4b5563', lineHeight: 1.5 }}>{offer.offerDescription}</p>
                )}

                {offer.couponCode && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '10px', background: '#faf5ff', border: '1px dashed #a855f7' }}>
                    <strong style={{ fontSize: '0.85rem', letterSpacing: '0.06em', color: '#5b21b6' }}>{offer.couponCode}</strong>
                    <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={() => handleCopy(offer)}>
                      {copiedId === offer.id ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                    </button>
                  </div>
                )}

                <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', paddingTop: '6px' }}>
                  <button type="button" className="zorevi-btn zorevi-btn--outline" style={{ flex: 1 }} onClick={() => setSelectedOffer(offer)}>
                    View Offer
                  </button>
                  <Link
                    to={`/personal-stylists?city=${encodeURIComponent(offer.city || '')}`}
                    className="zorevi-btn zorevi-btn--primary"
                    style={{ flex: 1 }}
                  >
                    Book Stylist <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="discovery-empty">
          <Sparkles size={32} color="#7c3aed" />
          <h2>No active offers match this filter</h2>
          <p>Check all cities or explore our partner program to feature your brand.</p>
          <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => { setCityFilter('all'); setTypeFilter('all'); }}>
            Show All Offers
          </button>
        </div>
      )}

      <OfferDetailsModal offer={selectedOffer} isOpen={Boolean(selectedOffer)} onClose={() => setSelectedOffer(null)} />
    </main>
  );
}
