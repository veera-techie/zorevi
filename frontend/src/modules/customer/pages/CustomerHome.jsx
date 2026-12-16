import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  Crown,
  LayoutGrid,
  Shirt,
  Smile,
  Heart,
  Users,
  Scissors,
  Sparkles,
  Building2,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import DesignerCard from '../../../components/cards/DesignerCard';
import FashionHubCard from '../../../components/cards/FashionHubCard';
import HappyCustomersSection from '../../../components/testimonials/HappyCustomersSection';
import { SkeletonCard } from '../../../components/common/MotionPrimitives';
import { useApp } from '../../../context/AppContext';
import { useAuth } from '../../../context/AuthContext';
import { CATEGORIES, PRICE_BASE, PRICE_DURATION_HOURS } from '../../../constants';
import { ensureUniqueStylistImages } from '../../../services/publicDiscoveryData';
import usePublicDesigners from '../../../hooks/usePublicDesigners';
import apiClient from '../../../services/apiClient';
import { isCustomerBooking } from '../../../utils';
import { resolveFashionHubImage } from '../../../utils/fashionHubImage';
import './CustomerHome.css';

const heroSlides = [
  {
    src: '/assets/images/carousel-male-stylist-1.jpg',
    alt: 'Male personal stylist recommending emerald green and burgundy tailored blazers to a client',
    objectPosition: 'center 20%',
  },
  {
    src: '/assets/images/carousel-female-stylist-1.jpg',
    alt: 'Female personal stylist recommending curated outfits on a rack to a client',
    objectPosition: 'center 30%',
  },
  {
    src: '/assets/images/carousel-male-stylist-2.jpg',
    alt: 'Male personal stylist presenting two curated outfits on hangers to a smiling client',
    objectPosition: 'center 22%',
  },
  {
    src: '/assets/images/carousel-female-stylist-2.jpg',
    alt: 'Female personal stylist styling an ivory sherwani outfit with a client',
    objectPosition: 'center 22%',
  },
];

const HUBS_CACHE_PREFIX = 'zorevi:customer-hubs:';
const hubsMemoryCache = new Map();

function normalizeHubCityKey(city) {
  return String(city || '').trim().toLowerCase() || '__all__';
}

function getCachedCustomerHubs(city) {
  const key = normalizeHubCityKey(city);
  if (hubsMemoryCache.has(key)) {
    return hubsMemoryCache.get(key);
  }
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(`${HUBS_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    hubsMemoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function setCachedCustomerHubs(city, hubs) {
  const key = normalizeHubCityKey(city);
  hubsMemoryCache.set(key, hubs);
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(`${HUBS_CACHE_PREFIX}${key}`, JSON.stringify(hubs));
  } catch {
    // Ignore storage quota errors
  }
}

function mapDashboardFashionHub(hub) {
  return {
    ...hub,
    image: resolveFashionHubImage(hub),
    imageAlt: hub.name || 'Shopping mall interior',
    lat: hub.latitude ?? null,
    lng: hub.longitude ?? null,
  };
}

const categoryTerms = {
  all: [],
  mens: ["men's fashion", "men's styling", "men's & formal styling"],
  womens: ["women's fashion", "women's styling", "women's & bridal styling", "contemporary & occasion wear"],
  kids: ["kids' fashion", "kids' styling", "family styling"],
  couple: ['couple styling'],
  family: ['family styling', 'casual, fusion & family styling'],
  bridal: ['bridal & groom', "women's & bridal styling"],
  personal: ['personal styling', 'styling & consultation'],
};

function matchesCategory(designer, category) {
  if (category === 'all') return true;
  const terms = categoryTerms[category] || [];
  const title = (designer.title || '').toLowerCase();
  if (terms.some((term) => title.includes(term.toLowerCase()))) return true;
  return (
    designer.specializations?.some((specialization) => {
      const value = specialization.toLowerCase();
      return terms.some((term) => value.includes(term.toLowerCase()) || term.toLowerCase().includes(value));
    }) || false
  );
}

function matchesCity(designer, city) {
  const selectedCityName = String(city || '').split(',')[0].trim().toLowerCase();
  if (!selectedCityName) return true;

  const locations = [designer.city, typeof designer.location === 'string' ? designer.location : ''];
  return locations.some((location) => String(location || '')
    .split(',')
    .some((part) => part.trim().toLowerCase() === selectedCityName));
}

function getCategoryIcon(id) {
  switch (id) {
    case 'all':
      return <LayoutGrid size={16} />;
    case 'mens':
      return <Shirt size={16} />;
    case 'womens':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2l6 4 6-4" />
          <path d="M12 6v3" />
          <path d="M4 14l3-5h10l3 5-3 8H7l-3-8z" />
        </svg>
      );
    case 'kids':
      return <Smile size={16} />;
    case 'couple':
      return <Heart size={16} />;
    case 'family':
      return <Users size={16} />;
    case 'bridal':
      return <Crown size={16} />;
    case 'personal':
      return <Scissors size={16} />;
    default:
      return <Sparkles size={16} />;
  }
}

export default function CustomerHome() {
  const { selectedCity, wishlist, userLocation, addToast } = useApp();
  const { user, sessionVerified } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const initialCachedHubs = getCachedCustomerHubs(selectedCity);
  const [displayFashionHubs, setDisplayFashionHubs] = useState(() => initialCachedHubs ?? []);
  const [loadingHubs, setLoadingHubs] = useState(() => initialCachedHubs === null);
  const timerRef = useRef(null);
  const { designers: liveDesigners, loading: loadingDesigners, error: designerLoadError } = usePublicDesigners(selectedCity);

  const displayDesigners = useMemo(
    () => liveDesigners.filter((designer) => matchesCity(designer, selectedCity)),
    [liveDesigners, selectedCity],
  );
  const filteredDesigners = useMemo(
    () => displayDesigners.filter((designer) => matchesCategory(designer, selectedCategory)),
    [displayDesigners, selectedCategory],
  );

  const [priorityBookings, setPriorityBookings] = useState([]);
  const [priorityBookingsLoaded, setPriorityBookingsLoaded] = useState(false);
  const roles = user?.roles || (user?.role ? [user.role] : []);
  const isCustomer = roles.includes('customer');

  useEffect(() => {
    let active = true;
    const cachedHubs = getCachedCustomerHubs(selectedCity);
    if (Array.isArray(cachedHubs)) {
      setDisplayFashionHubs(cachedHubs);
      setLoadingHubs(false);
    } else {
      setDisplayFashionHubs([]);
      setLoadingHubs(true);
    }

    apiClient.get(`/catalog/hubs?city=${encodeURIComponent(selectedCity || '')}`).then(({ data }) => {
      if (!active) return;
      const mapped = (data || []).slice(0, 4).map(mapDashboardFashionHub);
      setCachedCustomerHubs(selectedCity, mapped);
      setDisplayFashionHubs(mapped);
    }).catch((error) => {
      if (active) console.error('Could not load fashion hubs', error);
    }).finally(() => {
      if (active) setLoadingHubs(false);
    });
    return () => { active = false; };
  }, [selectedCity]);

  useEffect(() => {
    let active = true;
    if (!isCustomer || !sessionVerified) {
      setPriorityBookings([]);
      setPriorityBookingsLoaded(false);
      return undefined;
    }

    const loadPriorityBookings = () => {
      apiClient.get('/bookings').then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('The booking service returned an invalid response.');
        if (active) setPriorityBookings(data.filter((booking) => isCustomerBooking(booking, user)));
      }).catch((error) => {
        if (active) {
          console.error('Could not load priority booking actions', error);
          addToast(error.message || 'Could not load your priority booking actions.', 'error');
        }
      }).finally(() => {
        if (active) setPriorityBookingsLoaded(true);
      });
    };

    setPriorityBookingsLoaded(false);
    loadPriorityBookings();
    window.addEventListener('focus', loadPriorityBookings);
    return () => {
      active = false;
      window.removeEventListener('focus', loadPriorityBookings);
    };
  }, [isCustomer, sessionVerified, user, addToast]);

  const priorityItems = useMemo(() => {
    if (!isCustomer || !priorityBookingsLoaded) return [];

    return priorityBookings.flatMap((booking) => {
      const status = String(booking.status || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
      const paymentStatus = String(booking.paymentStatus || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
      const designerName = booking.designerName || 'your personal stylist';
      const bookingReference = booking.id;
      const detailsHref = `/customer/bookings/${encodeURIComponent(bookingReference)}`;
      const advanceDue = Math.max(0, Number(booking.advanceAmount || 0) - Number(booking.paidAdvanceAmount || 0));
      const balanceDue = Math.max(0, Number(booking.remainingAmount || 0) - Number(booking.paidBalanceAmount || 0));
      const title = booking.occasion || booking.service || 'Styling booking';

      if (paymentStatus === 'REFUND_DUE') return [];
      if (status === 'ALTERNATIVE_PROPOSED') {
        return [{
          id: `issue-${bookingReference}`,
          kind: 'issue',
          icon: AlertCircle,
          title: 'Review a proposed booking change',
          description: `${designerName} proposed a different time for ${title}. Review the proposal and accept or cancel it.`,
          action: 'Review proposal',
          href: '/customer/bookings',
          priority: 0,
          createdAt: booking.updatedAt || booking.createdAt,
        }];
      }
      if (status === 'AWAITING_PAYMENT' && advanceDue > 0) {
        return [{
          id: `advance-${bookingReference}`,
          kind: 'payment',
          icon: CreditCard,
          title: 'Booking confirmed — advance payment due',
          description: `Pay ₹${advanceDue.toLocaleString('en-IN')} for booking #${bookingReference} with ${designerName}.`,
          action: 'Pay advance',
          href: `/customer/checkout?bookingReference=${encodeURIComponent(bookingReference)}&stage=ADVANCE`,
          priority: 1,
          createdAt: booking.updatedAt || booking.createdAt,
        }];
      }
      if (status === 'COMPLETED' && balanceDue > 0) {
        return [{
          id: `balance-${bookingReference}`,
          kind: 'payment',
          icon: CreditCard,
          title: 'Remaining payment due',
          description: `Pay the outstanding ₹${balanceDue.toLocaleString('en-IN')} for completed booking #${bookingReference}.`,
          action: 'Pay balance',
          href: `/customer/checkout?bookingReference=${encodeURIComponent(bookingReference)}&stage=BALANCE`,
          priority: 2,
          createdAt: booking.updatedAt || booking.createdAt,
        }];
      }
      if (status === 'PENDING_APPROVAL') {
        return [{
          id: `request-${bookingReference}`,
          kind: 'booking',
          icon: AlertCircle,
          title: 'Booking request awaiting review',
          description: `Your request with ${designerName} for ${title} is awaiting a response.`,
          action: 'View request',
          href: detailsHref,
          priority: 3,
          createdAt: booking.createdAt,
        }];
      }
      if (status === 'CONFIRMED') {
        return [{
          id: `confirmed-${bookingReference}`,
          kind: 'confirmation',
          icon: CheckCircle2,
          title: 'Your booking is confirmed',
          description: `${title} with ${designerName}${booking.date ? ` on ${booking.date}` : ''}.`,
          action: 'View booking',
          href: detailsHref,
          priority: 4,
          createdAt: booking.updatedAt || booking.createdAt,
        }];
      }
      return [];
    }).sort((left, right) => new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime()
      || left.priority - right.priority)
      .slice(0, 1);
  }, [isCustomer, priorityBookings, priorityBookingsLoaded]);
  const latestPriorityItem = priorityItems[0] || null;
  const LatestPriorityIcon = latestPriorityItem?.icon;

  // Saved personal stylists
  const savedDesigners = displayDesigners.filter((d) =>
    wishlist?.some((w) => w.type === 'designer' && w.itemId === d.id)
  );

  const changeHeroSlide = (direction) => {
    setActiveHeroSlide((current) => (current + direction + heroSlides.length) % heroSlides.length);
  };

  useEffect(() => {
    if (isPaused) return;
    timerRef.current = setInterval(() => {
      setActiveHeroSlide((curr) => (curr + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timerRef.current);
  }, [isPaused]);

  const welcomePanelContent = (
    <div className="customer-home-welcome-content">
      <div className="customer-home-welcome-text">
        <h2>Welcome back, {user?.name?.split(' ')[0] || 'Praveen'}! 👋</h2>
        <p>Explore personal stylists, shopping malls, and upcoming styling appointments in {selectedCity}.</p>
      </div>
      {isCustomer && latestPriorityItem && (
        <div className={`customer-home-notification customer-home-notification--${latestPriorityItem.kind}`}>
          <span className="customer-home-notification__icon" aria-hidden="true"><LatestPriorityIcon size={16} /></span>
          <span className="customer-home-notification__text">
            <strong>{latestPriorityItem.title}</strong>
            <span>{latestPriorityItem.description}</span>
          </span>
          <span className="customer-home-notification__action">
            {latestPriorityItem.action} <ArrowRight size={14} />
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="customer-dashboard-home">
      {/* 1. PERSONALIZED WELCOME GREETING */}
      {isCustomer && latestPriorityItem ? (
        <Link
          className="customer-home-welcome-bar customer-home-welcome-bar--interactive"
          to={latestPriorityItem.href}
          aria-label={`${latestPriorityItem.title}. ${latestPriorityItem.description} ${latestPriorityItem.action}`}
          title={`${latestPriorityItem.title}. ${latestPriorityItem.description}`}
        >
          {welcomePanelContent}
        </Link>
      ) : (
        <div className="customer-home-welcome-bar">{welcomePanelContent}</div>
      )}

      {/* HERO PROMOTIONAL BANNER */}
      <section className="customer-home-hero" aria-labelledby="customer-home-title">
        <div className="customer-home-hero__copy">
          <h1 id="customer-home-title">
            Fashion for Everyone.
            <span>Style for Every Occasion.</span>
          </h1>
          <p className="customer-home-hero__description">
            Discover personal stylists, explore nearby malls, and book your personalized styling experience.
          </p>
          <div className="customer-home-hero__actions">
            <Link to="/customer/personal-stylists" className="zorevi-btn zorevi-btn--hero-primary">
              <span>Explore Personal Stylists</span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/customer/malls" className="zorevi-btn zorevi-btn--hero-secondary">
              <span>Find Nearby Malls</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>

        <div
          className="customer-home-hero__visual"
          aria-roledescription="carousel"
          aria-label="Personal stylist and customer sessions"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
        >
          <div className="customer-home-hero__image-frame">
            {heroSlides.map((slide, index) => (
              <img
                key={slide.src}
                className={`customer-home-hero__image ${index === activeHeroSlide ? 'is-active' : ''}`}
                src={slide.src}
                alt={slide.alt}
                aria-hidden={index !== activeHeroSlide}
                style={{ objectPosition: slide.objectPosition || 'center center' }}
              />
            ))}

            {/* Price badge floating over image */}
            <div className="customer-home-price-card">
              <span className="customer-home-price-card__label">Starting at</span>
              <div className="customer-home-price-card__amount">
                <strong>₹{PRICE_BASE}</strong> <span>/ {PRICE_DURATION_HOURS} Hours</span>
              </div>
              <ul className="customer-home-price-card__list">
                <li><Check size={13} className="price-check-icon" strokeWidth={3} /> <span>Personal Stylist Consultation</span></li>
                <li><Check size={13} className="price-check-icon" strokeWidth={3} /> <span>Styling Assistance</span></li>
                <li><Check size={13} className="price-check-icon" strokeWidth={3} /> <span>Personalized Suggestions</span></li>
              </ul>
            </div>

            {/* Carousel navigation controls */}
            <button
              type="button"
              className="customer-home-hero__nav-btn prev"
              aria-label="Previous styling session"
              onClick={() => changeHeroSlide(-1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="customer-home-hero__nav-btn next"
              aria-label="Next styling session"
              onClick={() => changeHeroSlide(1)}
            >
              <ChevronRight size={20} />
            </button>

            {/* Pagination dots */}
            <div className="customer-home-hero__dots" role="group" aria-label="Slide indicators">
              {heroSlides.map((slide, index) => (
                <button
                  type="button"
                  key={slide.src}
                  className={`customer-home-hero__dot ${index === activeHeroSlide ? 'is-active' : ''}`}
                  aria-label={`Show styling session ${index + 1}`}
                  aria-pressed={index === activeHeroSlide}
                  onClick={() => setActiveHeroSlide(index)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CATEGORIES ROW */}
      <nav className="customer-home-categories" aria-label="Styling categories">
        {CATEGORIES.map((category) => (
          <button
            type="button"
            key={category.id}
            className={`customer-home-category ${selectedCategory === category.id ? 'is-active' : ''}`}
            aria-pressed={selectedCategory === category.id}
            onClick={() => setSelectedCategory(category.id)}
          >
            <span className="category-icon">{getCategoryIcon(category.id)}</span>
            <span>{category.label}</span>
          </button>
        ))}
      </nav>

      {/* 5. NEARBY PERSONAL STYLISTS SECTION */}
      <section className="customer-home-designers" aria-labelledby="customer-home-designers-title">
        <div className="customer-home-section-heading">
          <div className="customer-home-heading-title">
            <Crown size={22} className="crown-icon" />
            <h2 id="customer-home-designers-title">Nearby Personal Stylists in {selectedCity}</h2>
          </div>
          <Link to="/customer/personal-stylists" className="customer-home-section-heading__view-all">
            <span>View all</span>
            <ArrowRight size={17} />
          </Link>
        </div>

        {loadingDesigners && displayDesigners.length === 0 ? (
          <div className="customer-home-designers__grid" aria-busy="true" aria-label="Loading personal stylists">
            {[0, 1, 2, 3].map((idx) => (
              <SkeletonCard key={idx} height={410} />
            ))}
          </div>
        ) : designerLoadError && displayDesigners.length === 0 ? (
          <div className="customer-home-designers__empty" role="alert">
            <h3>Live personal stylist profiles could not be loaded</h3>
            <p>{designerLoadError}</p>
          </div>
        ) : filteredDesigners.length > 0 ? (
          <div className="customer-home-designers__grid">
            {ensureUniqueStylistImages(filteredDesigners).map((designer) => (
              <DesignerCard
                key={designer.id}
                designer={designer}
                role="customer"
                variant="dashboard"
                showBookBtn={false}
              />
            ))}
          </div>
        ) : (
          <div className="customer-home-designers__empty" role="status">
            <h3>No personal stylists are currently listed in {selectedCity}</h3>
            <p>Try another styling category or choose a different location from the header.</p>
          </div>
        )}
      </section>

      {/* 6. NEARBY FASHION HUBS SECTION */}
      <section className="customer-home-malls" aria-labelledby="customer-home-malls-title">
        <div className="customer-home-section-heading">
          <div className="customer-home-heading-title">
            <Building2 size={22} className="crown-icon" />
            <h2 id="customer-home-malls-title">Nearby Fashion Hubs in {userLocation?.locality || selectedCity}</h2>
          </div>
          <Link to="/customer/fashion-hubs" className="customer-home-section-heading__view-all">
            <span>View all</span>
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="customer-home-malls__grid">
          {loadingHubs && displayFashionHubs.length === 0
            ? [0, 1, 2, 3].map((idx) => <SkeletonCard key={idx} height={280} />)
            : displayFashionHubs.map((hub) => (
              <FashionHubCard key={hub.id} hub={hub} role="customer" />
            ))}
        </div>
      </section>

      {/* 7. SAVED / FAVOURITE PERSONAL STYLISTS (If any) */}
      {savedDesigners.length > 0 && (
        <section className="customer-home-saved" style={{ marginTop: '44px' }}>
          <div className="customer-home-section-heading">
            <div className="customer-home-heading-title">
              <Heart size={22} color="#EC4899" />
              <h2>Your Saved Personal Stylists</h2>
            </div>
            <Link to="/customer/wishlist" className="customer-home-section-heading__view-all">
              <span>View wishlist</span>
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="customer-home-designers__grid">
            {ensureUniqueStylistImages(savedDesigners.slice(0, 4)).map((designer) => (
              <DesignerCard
                key={designer.id}
                designer={designer}
                role="customer"
                variant="dashboard"
                showBookBtn={false}
              />
            ))}
          </div>
        </section>
      )}

      {/* 8. HAPPY CUSTOMERS EXPERIENCE */}
      <HappyCustomersSection variant="customer" />

    </div>
  );
}
