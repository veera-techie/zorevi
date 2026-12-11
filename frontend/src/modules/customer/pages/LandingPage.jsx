import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MapPin, Search, Sparkles, Star } from 'lucide-react';
import BookingModal from '../../../components/cards/BookingModal';
import PublicDesignerCard from '../../../components/cards/PublicDesignerCard';
import PublicMallCard from '../../../components/cards/PublicMallCard';
import { useApp } from '../../../context/AppContext';
import usePublicDesigners from '../../../hooks/usePublicDesigners';
import { mergeWithDemoDesigners } from '../../../services/publicDesignersService';
import apiClient from '../../../services/apiClient';
import { discoveryCategories, designerStyleFilters, ensureUniqueStylistImages, publicDesigners, publicMalls } from '../../../services/publicDiscoveryData';
import './LandingPage.css';

const SHOPPING_EXPERIENCES = [
  {
    id: 'family-fashion',
    image: '/assets/images/zorevi-family-fashion.png',
    alt: 'A South Asian family celebrating together in coordinated festive fashion with personal stylist',
    category: 'Family Styling',
    objectPosition: 'right center',
  },
  {
    id: 'wedding-sherwani',
    image: '/assets/images/hero-exp-wedding-sherwani.jpg',
    alt: 'Groom in royal wedding sherwani fitted by personal stylist with smiling parents in showroom',
    category: 'Wedding & Bridal',
    objectPosition: 'center 18%',
  },
  {
    id: 'suit-fitting',
    image: '/assets/images/hero-exp-suit-fitting.jpg',
    alt: 'Gentleman having dark navy luxury suit shoulders fitted by stylist in menswear boutique',
    category: "Men's Luxury",
    objectPosition: 'center 18%',
  },
  {
    id: 'casual-shopping',
    image: '/assets/images/hero-exp-casual-shopping.jpg',
    alt: 'Man shopping for resort linen shirts with stylist in high-end boutique',
    category: 'Casual & Resort',
    objectPosition: 'center 18%',
  },
];

const FEATURED_FASHION_PLACES = [
  {
    id: 'fashion-store',
    name: 'Fashion Store',
    kind: 'Fashion store',
    location: 'Hyderabad, Telangana',
    image: '/assets/images/hero-exp-casual-shopping.jpg',
    imageAlt: 'A customer and stylist browsing clothing in a fashion store',
    mapQuery: 'fashion store',
    viewLabel: 'View Fashion Stores',
    viewTo: '/explore/fashion-hubs?category=luxury',
  },
  {
    id: 'designer-boutique',
    name: 'Fashion Boutique',
    kind: 'Fashion boutique',
    location: 'Hyderabad, Telangana',
    image: '/assets/images/hero-slide-family-shopping.jpg',
    imageAlt: 'A family shopping inside a fashion boutique',
    mapQuery: 'designer boutique',
    viewLabel: 'View Fashion Boutique',
    viewTo: '/explore/fashion-hubs?category=designer',
  },
];

const SAMPLE_TESTIMONIALS = [
  { id: 'sample-1', customerName: 'Sample customer', rating: 5, comment: 'A personal stylist helped me find an outfit that felt comfortable and true to my style.' },
  { id: 'sample-2', customerName: 'Sample customer', rating: 5, comment: 'The shopping plan made choosing a look for a special occasion feel much easier.' },
  { id: 'sample-3', customerName: 'Sample customer', rating: 5, comment: 'I appreciated having thoughtful suggestions that worked for my budget and schedule.' },
];

const HOW_IT_WORKS_STEPS = [
  { number: '01', title: 'Explore personal stylists', text: 'Browse specialties, sample profiles and fashion hubs around your city.' },
  { number: '02', title: 'Choose a session', text: 'Pick a stylist and share your occasion, preferences and ideal meeting time.' },
  { number: '03', title: 'Enjoy a personal edit', text: 'Meet at a participating fashion hub or agree on another session format.' },
];

const loadSavedDesignerSocialAccounts = () => {
  try {
    const savedProfile = JSON.parse(localStorage.getItem('zorevi-designer-profile') || '{}');
    return savedProfile?.socialAccounts || {};
  } catch {
    return {};
  }
};

export default function LandingPage() {
  const { selectedCity, userLocation, addToast } = useApp();
  const { designers: liveDesigners, loading: loadingDesigners, error: designerLoadError } = usePublicDesigners(selectedCity);
  const homeRef = useRef(null);
  const cursorRef = useRef(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [savedDesignerSocialAccounts] = useState(loadSavedDesignerSocialAccounts);
  const [bookingDesigner, setBookingDesigner] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [websiteReviews, setWebsiteReviews] = useState([]);

  useEffect(() => {
    let active = true;
    apiClient.get('/public/website-reviews').then(({ data }) => {
      if (active && Array.isArray(data)) setWebsiteReviews(data);
    }).catch((error) => {
      if (active) addToast(error.message || 'Could not load customer reviews.', 'error');
    });
    return () => { active = false; };
  }, [addToast]);

  // Shopping experience carousel state
  const [currentExpSlide, setCurrentExpSlide] = useState(0);
  const [isExpHovered, setIsExpHovered] = useState(false);
  const [expProgressKey, setExpProgressKey] = useState(0);

  useEffect(() => {
    if (isExpHovered) return;
    const timer = setInterval(() => {
      setCurrentExpSlide((prev) => (prev + 1) % SHOPPING_EXPERIENCES.length);
      setExpProgressKey((prev) => prev + 1);
    }, 6000);
    return () => clearInterval(timer);
  }, [isExpHovered]);

  useEffect(() => {
    const home = homeRef.current;
    const cursor = cursorRef.current;
    const supportsDecorativeCursor = window.matchMedia(
      '(pointer: fine) and (prefers-reduced-motion: no-preference)',
    ).matches;

    if (!home || !cursor || !supportsDecorativeCursor) return undefined;

    const handlePointerMove = (event) => {
      cursor.style.left = `${event.clientX + 16}px`;
      cursor.style.top = `${event.clientY + 13}px`;
      cursor.classList.add('is-visible');
    };
    const handlePointerLeave = () => cursor.classList.remove('is-visible');

    home.addEventListener('pointermove', handlePointerMove, { passive: true });
    home.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      home.removeEventListener('pointermove', handlePointerMove);
      home.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  const filteredDesigners = useMemo(() => {
    const category = discoveryCategories.find((item) => item.id === selectedCategory) || discoveryCategories[0];
    const query = searchQuery.trim().toLowerCase();
    return mergeWithDemoDesigners(liveDesigners, publicDesigners)
      .filter((designer) => designer.location.toLowerCase() === selectedCity.toLowerCase())
      .filter((designer) => !query || [
        designer.name,
        designer.title,
        designer.location,
        designer.area,
        ...designer.specializations,
      ].some((value) => value.toLowerCase().includes(query)))
      .filter((designer) => !category.terms.length
        || category.terms.some((term) => designer.specializations.some((specialization) => specialization.toLowerCase() === term)))
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'price-low') return a.startingPrice - b.startingPrice;
        if (sortBy === 'price-high') return b.startingPrice - a.startingPrice;
        if (sortBy === 'experience') return b.yearsExperience - a.yearsExperience;
        return 0;
      });
  }, [liveDesigners, searchQuery, selectedCategory, selectedCity, sortBy]);

  const handleBook = (designer) => {
    setBookingDesigner(designer);
    setBookingOpen(true);
  };

  return (
    <main className="public-home" ref={homeRef}>
      <div className="public-home__ambience" aria-hidden="true">
        <Sparkles className="public-home__ambient-star public-home__ambient-star--one" />
        <Sparkles className="public-home__ambient-star public-home__ambient-star--two" />
        <Sparkles className="public-home__ambient-star public-home__ambient-star--three" />
      </div>
      <div className="public-home__cursor" ref={cursorRef} aria-hidden="true">
        <svg viewBox="0 0 40 40" focusable="false">
          <path d="M18.5 18.5C16.2 9.4 8.5 5.8 5.4 9.4c-3.1 3.7 1.8 10.1 12.1 11.7C7.2 23 5.5 29.8 9.5 32.4c3.8 2.4 9.3-2.7 10.5-10.4 1.2 7.7 6.7 12.8 10.5 10.4 4-2.6 2.3-9.4-8-11.3 10.3-1.6 15.2-8 12.1-11.7-3.1-3.6-10.8 0-13.1 9.1-.2-3.2-.8-5.8-1.5-8-.7 2.2-1.3 4.8-1.5 8Z" fill="url(#home-butterfly-gradient)" />
          <path d="M20 18.5c-1.3 3.4-1.3 7 0 10.5 1.3-3.5 1.3-7.1 0-10.5Z" fill="#5420A3" />
          <defs>
            <linearGradient id="home-butterfly-gradient" x1="6" y1="8" x2="35" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C084FC" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
        </svg>
        <span className="public-home__cursor-star public-home__cursor-star--one">✦</span>
        <span className="public-home__cursor-star public-home__cursor-star--two">✧</span>
      </div>
      <div className="public-home__inner">
        <section className="public-hero" aria-labelledby="public-home-title">
          {/* Left Column: Original Text & Actions Kept Intact (As Is) */}
          <div className="public-hero__copy">
            <p className="discovery-eyebrow">
              <Sparkles size={15} /> PERSONAL STYLE, MADE MORE ACCESSIBLE
            </p>
            <h1 id="public-home-title">
              Find your style with <span>Zorevi.</span>
            </h1>
            <p className="public-hero__description">
              Discover personal stylists and styling ideas for every person, identity and occasion.
            </p>
            <div className="public-hero__actions">
              <Link to="/explore/designers" className="zorevi-btn zorevi-btn--primary public-hero__primary">
                Explore Personal Stylists <ArrowRight size={17} />
              </Link>
              <Link to="/explore/fashion-hubs" className="zorevi-btn zorevi-btn--outline">
                <MapPin size={16} /> Find Nearby Fashion Hubs
              </Link>
            </div>
            <div className="public-hero__location">
              <MapPin size={15} />
              <span>
                Exploring near <strong>{userLocation?.locality ? `${userLocation.locality}, ${userLocation.city || selectedCity}` : selectedCity}</strong>
              </span>
              {userLocation?.isDetected && (
                <span className="public-hero__gps-pill" style={{ marginLeft: '6px', fontSize: '0.7rem', padding: '2px 7px', background: '#ECFDF5', color: '#059669', borderRadius: '999px', fontWeight: 600 }}>
                  ✓ GPS Active
                </span>
              )}
            </div>
          </div>

          {/* Right Column: Auto-scrolling Shopping Experiences (2-second interval) */}
          <div
            className="public-hero__visual public-hero__visual--carousel"
            onMouseEnter={() => setIsExpHovered(true)}
            onMouseLeave={() => setIsExpHovered(false)}
            aria-label="Shopping Experience Showcase"
          >
            {/* Stacked Experience Slides */}
            {SHOPPING_EXPERIENCES.map((exp, index) => {
              const isActive = index === currentExpSlide;
              return (
                <div
                  key={exp.id}
                  className={`public-hero__exp-slide ${isActive ? 'is-active' : ''}`}
                  aria-hidden={!isActive}
                >
                  <img
                    src={exp.image}
                    alt={exp.alt}
                    className="public-hero__exp-image"
                    style={{ objectPosition: exp.objectPosition || 'right center' }}
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                </div>
              );
            })}

            {/* Live Category Tag Top */}
            <div className="public-hero__exp-top-badge">
              <span className="public-hero__exp-tag">
                <Sparkles size={12} /> {SHOPPING_EXPERIENCES[currentExpSlide].category}
              </span>
              <span className="public-hero__exp-counter">
                0{currentExpSlide + 1} / 0{SHOPPING_EXPERIENCES.length}
              </span>
            </div>

            {/* 4 Interactive Progress Dots (2-second fill animation) */}
            <div className="public-hero__exp-dots" role="tablist" aria-label="Shopping experiences">
              {SHOPPING_EXPERIENCES.map((exp, index) => {
                const isActive = index === currentExpSlide;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${index + 1}: ${exp.category}`}
                    className={`public-hero__exp-dot ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setCurrentExpSlide(index);
                      setExpProgressKey((k) => k + 1);
                    }}
                  >
                    {isActive && !isExpHovered && (
                      <span
                        key={expProgressKey}
                        className="public-hero__exp-dot-fill"
                        style={{ animationDuration: '6000ms' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="public-discovery-section" aria-labelledby="public-designers-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">Explore your next look</p>
              <h2 id="public-designers-title">Personal Stylists near {selectedCity}</h2>
            </div>
            <Link to="/explore/designers" className="public-section-link">See all personal stylists <ArrowRight size={15} /></Link>
          </div>

          <div className="discovery-chip-row public-home__categories" role="group" aria-label="Filter personal stylists by style">
            {designerStyleFilters.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`discovery-chip ${selectedCategory === category.id ? 'is-active' : ''}`}
                aria-pressed={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.label}
              </button>
            ))}
          </div>

          <div className="public-home__controls">
            <label className="discovery-search">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search personal stylists, styles or areas</span>
              <input
                type="search"
                placeholder="Search personal stylists, styles or areas"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
            <label className="discovery-sort">
              <span className="sr-only">Sort personal stylists</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="recommended">Recommended</option>
                <option value="rating">Highest rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="experience">Most experience</option>
              </select>
            </label>
            <span className="public-home__count" aria-live="polite">{filteredDesigners.length} personal stylists</span>
          </div>

          {loadingDesigners && <p role="status">Refreshing personal stylist profiles…</p>}
          {designerLoadError && <p role="alert">Live personal stylist profiles could not be refreshed. Showing available profiles instead.</p>}

          {filteredDesigners.length ? (
            <div className="public-designer-grid">
              {ensureUniqueStylistImages(filteredDesigners.slice(0, 4)).map((designer) => {
                const cardDesigner = designer.id === 'des-001'
                  ? { ...designer, socialAccounts: { ...designer.socialAccounts, ...savedDesignerSocialAccounts } }
                  : designer;
                return <PublicDesignerCard key={designer.id} designer={cardDesigner} onBook={handleBook} />;
              })}
            </div>
          ) : (
            <div className="discovery-empty">
              <h3>No personal stylists for this search</h3>
              <p>Try another style or select a different city.</p>
              <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}>
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="public-discovery-section public-how-it-works" aria-labelledby="public-how-it-works-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">A simple way to find your look</p>
              <h2 id="public-how-it-works-title">How Zorevi works</h2>
            </div>
            <Link to="/how-it-works" className="public-section-link">More about the experience <ArrowRight size={15} /></Link>
          </div>
          <div className="public-how-it-works__grid">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <article className="public-how-it-works__card" key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-discovery-section public-partner-slots" aria-labelledby="public-partner-slots-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">Coming soon</p>
              <h2 id="public-partner-slots-title">Brand &amp; mall styling sessions</h2>
            </div>
          </div>
          <p className="public-section-subtitle">A preview of the partner offers we plan to list once venues and schedules are confirmed.</p>
          <div className="public-partner-slots__grid">
            {[
              { kind: 'Brand partner', title: 'Featured brand styling', details: 'Saturday & Sunday · 4:00–9:00 PM' },
              { kind: 'Mall partner', title: 'In-mall personal styling', details: 'Weekend sessions · Schedule to be confirmed' },
            ].map((slot) => (
              <article className="public-partner-slot" key={slot.kind}>
                <span className="public-partner-slot__badge">Partner slot preview</span>
                <p>{slot.kind}</p>
                <h3>{slot.title}</h3>
                <strong>{slot.details}</strong>
                <small>Placeholder only — no partner or appointment is confirmed yet.</small>
              </article>
            ))}
          </div>
        </section>

        <section className="public-discovery-section public-home__mall-section" aria-labelledby="public-malls-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">Plan a day out</p>
              <h2 id="public-malls-title">Explore fashion hubs in {selectedCity}</h2>
            </div>
            <Link to="/explore/fashion-hubs" className="public-section-link">See fashion hubs directory <ArrowRight size={15} /></Link>
          </div>
          <p className="public-section-subtitle">Discover premier shopping malls, designer boutiques, and luxury fashion destinations.</p>
          {selectedCity === 'Hyderabad' ? (
            <div className="public-mall-grid">
              <PublicMallCard mall={publicMalls[0]} title="Fashion Malls" />
              {FEATURED_FASHION_PLACES.map((place) => {
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.mapQuery}, Hyderabad, Telangana`)}`;
                return (
                  <article className="public-mall-card" key={place.id}>
                    <a href={mapsUrl} className="public-mall-card__image-link" target="_blank" rel="noreferrer" aria-label={`Find ${place.name} in Hyderabad`}>
                      <img src={place.image} alt={place.imageAlt} loading="lazy" />
                      <span>{place.kind}</span>
                    </a>
                    <div className="public-mall-card__content">
                      <h3>{place.name}</h3>
                      <p><MapPin size={15} /> {place.location}</p>
                      <div className="public-mall-card__actions">
                        <Link className="zorevi-btn zorevi-btn--outline" to="/explore/designers">Explore personal stylists</Link>
                        <Link className="public-mall-card__map-link" to={place.viewTo}>{place.viewLabel} <ArrowUpRight size={14} /></Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="discovery-empty discovery-empty--compact">
              <p>Fashion hubs directory currently has official-source entries for Hyderabad.</p>
              <Link to="/explore/fashion-hubs" className="zorevi-btn zorevi-btn--outline">Browse fashion hubs</Link>
            </div>
          )}
        </section>

        <section className="public-discovery-section" aria-labelledby="public-reviews-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">From the community</p>
              <h2 id="public-reviews-title">Loved by people who found their style</h2>
            </div>
          </div>
          {websiteReviews.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              {websiteReviews.slice(0, 6).map((review) => (
                <article key={review.id} style={{ background: '#FFFFFF', border: '1px solid #EDE9FE', borderRadius: 20, padding: 22, boxShadow: '0 8px 24px rgba(76, 29, 149, 0.06)' }}>
                  <div aria-label={`${review.rating} out of 5 stars`} style={{ display: 'flex', gap: 3, marginBottom: 12 }}>
                    {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={16} fill={star <= review.rating ? '#F59E0B' : 'none'} color={star <= review.rating ? '#F59E0B' : '#D1D5DB'} />)}
                  </div>
                  <p style={{ color: '#374151', lineHeight: 1.6, margin: '0 0 16px' }}>&ldquo;{review.comment}&rdquo;</p>
                  <strong style={{ color: '#1E1B4B' }}>{review.customerName || 'Zorevi customer'}</strong>
                  <span style={{ display: 'block', color: '#6B7280', fontSize: '0.76rem', marginTop: 3 }}>Verified completed booking</span>
                </article>
              ))}
            </div>
          ) : (
            <>
              <p className="public-testimonial-note">Illustrative sample testimonials, not real customer reviews. Verified customer stories will replace these once available.</p>
              <div className="public-testimonial-grid">
                {SAMPLE_TESTIMONIALS.map((review) => (
                  <article className="public-testimonial-card" key={review.id}>
                    <div aria-label={`${review.rating} out of 5 stars`} className="public-testimonial-card__stars">
                      {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={16} fill="#F59E0B" color="#F59E0B" />)}
                    </div>
                    <p>&ldquo;{review.comment}&rdquo;</p>
                    <strong>{review.customerName}</strong>
                    <span>Illustrative sample</span>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="public-designer-invitation" aria-labelledby="designer-invitation-title">
          <div className="public-designer-invitation__mark" aria-hidden="true"><Sparkles size={26} /></div>
          <div>
            <p className="discovery-eyebrow">For personal stylists</p>
            <h2 id="designer-invitation-title">Make room for your next creative chapter.</h2>
            <p>Build a profile, showcase your work and connect with customers looking for a personal style partner.</p>
          </div>
          <div className="public-designer-invitation__actions">
            <Link to="/for-designers" className="zorevi-btn zorevi-btn--outline">Learn about Zorevi</Link>
            <Link to="/designer/apply" className="zorevi-btn zorevi-btn--primary">Apply to join Zorevi <ArrowRight size={16} /></Link>
            <Link to="/designer/login" className="public-section-link">Personal stylist sign in</Link>
          </div>
        </section>
      </div>
      {bookingOpen && (
        <BookingModal isOpen={bookingOpen} onClose={() => setBookingOpen(false)} initialDesigner={bookingDesigner} />
      )}
    </main>
  );
}
