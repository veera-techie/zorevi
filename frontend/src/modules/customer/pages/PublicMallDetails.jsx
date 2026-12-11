import { useState, useMemo, useLayoutEffect, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin, Star, Clock, Navigation, ShoppingBag,
  ChevronLeft, Sparkles, CheckCircle2, Tag, Copy, Check,
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import usePublicDesigners from '../../../hooks/usePublicDesigners';
import usePageMeta from '../../../hooks/usePageMeta';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import { calculateHaversineDistance, formatDistance, isCurrentlyOpen } from '../../../services/locationService';
import { resolveFashionHubImage } from '../../../utils/fashionHubImage';
import ImageWithFallback from '../../../components/common/ImageWithFallback';
import BookingModal from '../../../components/cards/BookingModal';
import CustomerAccessDialog from '../../../components/common/CustomerAccessDialog';

export default function PublicMallDetails({ role = 'public' }) {
  const { mallId, hubId, id } = useParams();
  const targetId = hubId || mallId || id;
  const { isCustomer } = useAuth();
  const { userLocation, addToast } = useApp();

  const [hub, setHub] = useState(null);
  const [hubError, setHubError] = useState('');
  const [hubOffers, setHubOffers] = useState([]);
  const [copiedId, setCopiedId] = useState('');
  const [bookingDesigner, setBookingDesigner] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [accessDialogDesigner, setAccessDialogDesigner] = useState(null);

  usePageMeta({
    title: hub ? `${hub.name} — Shopping Destination` : 'Shopping Destination',
    description: hub?.description || 'Explore participating brand stores, active promotions, and verified personal stylists at this shopping destination.',
  });

  useEffect(() => {
    let active = true;
    setHub(null);
    setHubError('');
<<<<<<< HEAD
    apiClient.get(`/catalog/hubs/${encodeURIComponent(targetId || '')}`).then(({ data }) => {
      if (active) setHub({ ...data, image: resolveFashionHubImage(data), locality: data.city, fashionStores: data.fashionStores || 0,
        lat: data.latitude ?? null, lng: data.longitude ?? null });
    }).catch((error) => { if (active) setHubError(error.message || 'Could not load this fashion hub.'); });
=======
    apiClient.get(`/catalog/hubs/${encodeURIComponent(targetId || '')}`)
      .then(({ data }) => {
        if (active) {
          setHub({
            ...data,
            image: data.image || '',
            locality: data.city,
            fashionStores: data.fashionStores || 0,
            lat: data.latitude ?? null,
            lng: data.longitude ?? null,
          });
        }
      })
      .catch((error) => {
        if (active) setHubError(error.message || 'Could not load this shopping destination.');
      });
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
    return () => { active = false; };
  }, [targetId]);

  useEffect(() => {
    let active = true;
    if (!targetId) return undefined;
    apiClient.get(`/catalog/offers?hubId=${encodeURIComponent(targetId)}`)
      .then(({ data }) => {
        if (active && Array.isArray(data)) setHubOffers(data);
      })
      .catch(() => {
        if (active) setHubOffers([]);
      });
    return () => { active = false; };
  }, [targetId]);

  const { designers: cityStylists, loading: loadingStylists } = usePublicDesigners(hub?.city || '');

  const linkedStylists = useMemo(() => {
    if (!hub) return [];
    const hubLower = hub.name.toLowerCase();
    const matched = cityStylists.filter((s) =>
      (s.meetingLocations || []).some((loc) => loc.toLowerCase().includes(hubLower) || hubLower.includes(loc.toLowerCase())),
    );
    return matched.length > 0 ? matched : cityStylists.slice(0, 6);
  }, [cityStylists, hub]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [targetId]);

  const openStatus = useMemo(() => isCurrentlyOpen(hub?.openingHours), [hub?.openingHours]);

  const distanceFormatted = useMemo(() => {
    if (userLocation?.lat && userLocation?.lng && hub?.lat && hub?.lng) {
      return formatDistance(calculateHaversineDistance(userLocation.lat, userLocation.lng, hub.lat, hub.lng));
    }
    return hub?.city || 'Destination';
  }, [userLocation, hub]);

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hub?.name || ''}, ${hub?.address || ''}`)}`;
  const backLink = role === 'customer' ? '/customer/fashion-hubs' : '/explore/fashion-hubs';

  const handleBookStylist = (stylist) => {
    if (!isCustomer) {
      setAccessDialogDesigner(stylist);
      return;
    }
    setBookingDesigner(stylist);
    setBookingOpen(true);
  };

  const handleCopyCoupon = async (offer) => {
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

  if (!hub) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        {hubError ? <p role="alert">{hubError}</p> : <p role="status">Loading shopping destination…</p>}
        <Link to={backLink} className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" style={{ marginTop: 12 }}>
          Back to Shopping Destinations
        </Link>
      </div>
    );
  }

  const allBrands = (hub.floors || []).flatMap((floor) =>
    (floor.stores || []).map((store) => ({ store, floor: floor.name })),
  );

  return (
    <div className="container" style={{ paddingTop: '24px', paddingBottom: '64px' }}>
      <div style={{ marginBottom: '16px' }}>
        <Link
          to={backLink}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            color: '#6B7280', fontSize: '0.88rem', textDecoration: 'none', fontWeight: 600,
          }}
        >
          <ChevronLeft size={16} /> Back to Shopping Destinations
        </Link>
      </div>

      {/* Hero Card */}
      <div
        style={{
          background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE',
          overflow: 'hidden', boxShadow: '0 8px 30px rgba(124, 58, 237, 0.06)', marginBottom: '28px',
        }}
      >
        <div style={{ height: '320px', width: '100%', position: 'relative' }}>
          <ImageWithFallback
            src={hub.image}
            alt={hub.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            fallbackType="mall"
          />
          <div
            style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              background: 'linear-gradient(transparent, rgba(15,23,42,0.88))',
              padding: '36px 28px 24px', color: '#FFFFFF',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span style={{ background: '#7C3AED', color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '6px', textTransform: 'uppercase' }}>
                Shopping Destination
              </span>
              <span style={{ background: openStatus.isOpen ? 'rgba(16, 185, 129, 0.9)' : 'rgba(239, 68, 68, 0.9)', color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '6px' }}>
                {openStatus.statusText}
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              {hub.name}
            </h1>
            <p style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.92rem', margin: '8px 0 0', opacity: 0.92, flexWrap: 'wrap' }}>
              <MapPin size={16} /> {hub.address} &middot; <strong style={{ color: '#E9D5FF' }}>{distanceFormatted}</strong>
            </p>
          </div>
        </div>

        <div style={{ padding: '18px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', background: '#FAFAFC' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Star size={18} fill="#F59E0B" color="#F59E0B" />
              <strong style={{ fontSize: '1.05rem', color: '#1E1B4B' }}>{hub.rating}</strong>
              <span style={{ color: '#6B7280', fontSize: '0.85rem' }}>({hub.reviewCount?.toLocaleString()} reviews)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#7C3AED', fontWeight: 650, fontSize: '0.9rem' }}>
              <ShoppingBag size={17} />
              <span>{hub.fashionStores ? `${hub.fashionStores}+ Fashion Stores` : 'Curated Retail Destination'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#059669', fontWeight: 650, fontSize: '0.9rem' }}>
              <Clock size={17} />
              <span>{hub.openingHours || '10:00 AM – 10:00 PM'}</span>
            </div>
          </div>

          <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="zorevi-btn zorevi-btn--primary">
            <Navigation size={15} /> Get Directions
          </a>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '24px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* About */}
          <section style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '24px' }}>
            <h2 style={{ fontSize: '1.2rem', color: '#1E1B4B', marginBottom: '10px' }}>About {hub.name}</h2>
            <p style={{ fontSize: '0.92rem', color: '#4B5563', lineHeight: '1.6', margin: 0 }}>
              {hub.description || `${hub.name} is a premier shopping destination in ${hub.city} with curated fashion outlets and Zorevi personal stylist services.`}
            </p>
            {hub.amenities?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
                {hub.amenities.map((amenity) => (
                  <span key={amenity} style={{ padding: '5px 12px', borderRadius: '999px', background: '#FAF5FF', border: '1px solid #EDE9FE', fontSize: '0.78rem', fontWeight: 600, color: '#5B21B6' }}>
                    {amenity}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Active Promotions & Coupons */}
          <section style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Tag size={18} color="#7C3AED" />
              <h2 style={{ fontSize: '1.2rem', color: '#1E1B4B', margin: 0 }}>Active Promotions &amp; Coupons</h2>
            </div>
            {hubOffers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {hubOffers.map((offer) => (
                  <div key={offer.id} style={{ padding: '16px', borderRadius: '14px', background: 'linear-gradient(135deg, #FAF5FF, #F3E8FF)', border: '1px solid #DDD6FE' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                      <div>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase' }}>{offer.partnerName}</span>
                        <h3 style={{ margin: '2px 0 6px', fontSize: '1rem', color: '#1E1B4B' }}>{offer.offerHeadline}</h3>
                      </div>
                      {offer.stylistTimings && (
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', background: '#ECFDF5', padding: '3px 9px', borderRadius: '999px' }}>
                          Stylist: {offer.stylistTimings}
                        </span>
                      )}
                    </div>
                    {offer.offerDescription && (
                      <p style={{ fontSize: '0.84rem', color: '#4B5563', margin: '0 0 10px' }}>{offer.offerDescription}</p>
                    )}
                    {offer.couponCode && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', background: '#FFFFFF', padding: '8px 12px', borderRadius: '10px', border: '1px dashed #A855F7' }}>
                        <span style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.06em', color: '#5B21B6' }}>
                          {offer.couponCode}
                        </span>
                        <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={() => handleCopyCoupon(offer)}>
                          {copiedId === offer.id ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy Coupon</>}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.86rem', color: '#6B7280', margin: 0 }}>
                Explore all active city-wide partner promotions on our <Link to="/offers" style={{ color: '#7C3AED', fontWeight: 600 }}>Offers page</Link>.
              </p>
            )}
          </section>

          {/* Participating Brand Stores */}
          <section style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '24px' }}>
            <h2 style={{ fontSize: '1.2rem', color: '#1E1B4B', marginBottom: '14px' }}>Participating Brand Stores</h2>
            {allBrands.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {allBrands.map(({ store, floor }) => (
                  <span key={`${floor}-${store}`} style={{ padding: '7px 14px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '999px', fontSize: '0.83rem', fontWeight: 600, color: '#374151' }}>
                    {store} <small style={{ color: '#9CA3AF', fontWeight: 500 }}>({floor})</small>
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.86rem', color: '#6B7280', margin: 0 }}>
                Over {hub.fashionStores || 30}+ fashion and lifestyle stores available on site.
              </p>
            )}
          </section>

          {/* Meeting Points */}
          {hub.meetingPoints?.length > 0 && (
            <section style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '24px' }}>
              <h2 style={{ fontSize: '1.2rem', color: '#1E1B4B', marginBottom: '12px' }}>Official Stylist Meeting Points</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {hub.meetingPoints.map((point) => (
                  <div key={point} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: '#F5F0FF', borderRadius: '12px', border: '1px solid #DDD6FE' }}>
                    <MapPin size={16} color="#7C3AED" />
                    <strong style={{ fontSize: '0.88rem', color: '#1E1B4B' }}>{point}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

<<<<<<< HEAD
        {/* Right Column: Stylists Available to Meet at this Hub */}
        <div>
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid #EDE9FE',
              padding: '26px',
              position: 'sticky',
              top: '90px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <Sparkles size={18} color="#7C3AED" />
              <h3 style={{ fontSize: '1.2rem', fontWeight: '750', color: '#1E1B4B', margin: 0 }}>
                Stylists Servicing This Hub
              </h3>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '20px', lineHeight: '1.5' }}>
              Personal stylist profiles will appear here when they are linked to this hub.
            </p>
=======
        {/* Right Column: Available Personal Stylists */}
        <aside style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <Sparkles size={18} color="#7C3AED" />
            <h2 style={{ fontSize: '1.2rem', color: '#1E1B4B', margin: 0 }}>Available Personal Stylists</h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '18px' }}>
            Book a verified personal stylist to meet you directly at {hub.name}.
          </p>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

          {loadingStylists ? (
            <p role="status" style={{ fontSize: '0.86rem', color: '#6B7280' }}>Loading personal stylists…</p>
          ) : linkedStylists.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {linkedStylists.map((stylist) => (
                <div key={stylist.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '14px', border: '1px solid #EDE9FE', background: '#FAFAFC' }}>
                  <ImageWithFallback
                    src={stylist.image || stylist.avatar}
                    alt={stylist.name}
                    fallbackType="designer"
                    style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link
                      to={role === 'customer' ? `/customer/designers/${stylist.id}` : `/designers/${stylist.id}`}
                      style={{ textDecoration: 'none', color: '#1E1B4B', fontWeight: 700, fontSize: '0.9rem' }}
                    >
                      {stylist.name}
                    </Link>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {stylist.title} &middot; {stylist.rating > 0 ? `★ ${stylist.rating.toFixed(1)}` : 'Verified'}
                    </div>
                    <span style={{ fontSize: '0.78rem', color: '#7C3AED', fontWeight: 700 }}>
                      ₹{stylist.startingPrice || 499} / {stylist.sessionDurationLabel || '2 Hours'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--primary zorevi-btn--sm"
                    onClick={() => handleBookStylist(stylist)}
                  >
                    Book Session
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>No verified personal stylists listed for {hub.city} yet.</p>
          )}

          <div style={{ marginTop: '18px', padding: '12px 14px', background: '#F5F3FF', borderRadius: '12px', border: '1px solid #DDD6FE', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <CheckCircle2 size={16} color="#7C3AED" style={{ flexShrink: 0, marginTop: '2px' }} />
            <p style={{ fontSize: '0.78rem', color: '#5B21B6', margin: 0, lineHeight: '1.45' }}>
              Selecting &ldquo;Book Session&rdquo; here automatically pre-fills {hub.name} as your meeting destination.
            </p>
          </div>
        </aside>
      </div>

      {bookingOpen && (
        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialDesigner={bookingDesigner}
          preselectedHub={hub}
        />
      )}

      {accessDialogDesigner && (
        <CustomerAccessDialog
          designer={accessDialogDesigner}
          intent="booking"
          isOpen={Boolean(accessDialogDesigner)}
          onClose={() => setAccessDialogDesigner(null)}
        />
      )}
    </div>
  );
}
