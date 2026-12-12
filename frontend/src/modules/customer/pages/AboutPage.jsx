import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Building2, CalendarDays,
  CheckCircle2, Crown, Heart, MapPin, Pause, Play,
  ShieldCheck, Sparkles, Store, Tag, UserCheck, Users,
} from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import { RevealSection } from '../../../components/common/MotionPrimitives';
import './AboutPage.css';

const PILLARS = [
  {
    id: 'stylists',
    icon: UserCheck,
    eyebrow: 'VETTED EXPERTISE',
    title: 'Verified Personal Stylists',
    short: 'Credential-checked fashion consultants ready for one-on-one styling.',
    detail:
      'Every personal fashion stylist on Zorevi completes credential, portfolio, and identity verification before appearing in customer searches. Explore real specialties, session pricing, and published client reviews before you book.',
    highlights: [
      'Specialties across Bridal, Ethnic, Menswear, Corporate & Casual edits',
      'Clear per-session duration and transparent upfront pricing',
      'Verified review ratings tied to completed Zorevi sessions',
    ],
    ctaLabel: 'Browse Personal Stylists',
    ctaTo: '/personal-stylists',
  },
  {
    id: 'hubs',
    icon: Building2,
    eyebrow: 'CURATED SPACES',
    title: 'Curated Shopping Destinations',
    short: 'Premier malls and brand stores mapped for effortless in-person walks.',
    detail:
      'Skip aimless wandering. Discover top malls and flagship stores across your city, inspect participating retail brands, see live stylist availability, and choose convenient in-mall meeting lounges.',
    highlights: [
      'Explore malls like Inorbit, Forum Sujana, GVK One & Next Galleria',
      'View participating brand stores and stylist meeting spots upfront',
      'Pair your destination visit with active store offers',
    ],
    ctaLabel: 'Discover Fashion Hubs',
    ctaTo: '/explore/fashion-hubs',
  },
  {
    id: 'occasions',
    icon: Heart,
    eyebrow: 'TAILORED TO YOU',
    title: 'Every Occasion & Budget',
    short: 'Guidance calibrated to your personal taste, comfort, and spend.',
    detail:
      'Whether preparing a wedding trousseau, refreshing workwear staples, or shopping with family, your stylist curates racks aligned with your silhouette preferences, palette, and budget.',
    highlights: [
      'Filter stylists by occasion, city, price range, and rating',
      'Individual, couple, wedding, or whole-family shopping assistance',
      'Unbiased styling advice focused on fit, versatility, and confidence',
    ],
    ctaLabel: 'Explore Active Offers',
    ctaTo: '/offers',
  },
  {
    id: 'transparent',
    icon: ShieldCheck,
    eyebrow: 'BUILT ON TRUST',
    title: 'Transparent Pricing & Booking',
    short: 'Upfront 30% booking advance with live schedule confirmation.',
    detail:
      'Know exact session fees before confirming. Pick your preferred date, time slot, and meeting hub, lock in your booking with a clear 30% advance flow, and track upcoming sessions from your dashboard.',
    highlights: [
      'Live stylist slot selection without endless back-and-forth',
      '30% upfront advance and remaining settlement at session completion',
      'Direct in-app chat once your booking request is confirmed',
    ],
    ctaLabel: 'Manage Bookings',
    ctaTo: '/bookings',
  },
];

const ECOSYSTEMS = [
  {
    id: 'shoppers',
    tabLabel: 'For Shoppers',
    icon: Users,
    eyebrow: 'CUSTOMER EXPERIENCE',
    title: 'Shop smarter with a trusted stylist by your side.',
    description:
      'Discover stylists near you, shortlist favourite profiles, lock in mall or boutique sessions, and unlock exclusive partner privileges.',
    image: '/assets/images/customer-login-family-lavender.jpg',
    alt: 'Stylish family enjoying personalized shopping guidance inside a luxury boutique mall',
    points: [
      'Compare verified stylist ratings, specialties, and hourly session pricing',
      'Save preferred stylists to your wishlist and book around your schedule',
      'Unlock active brand and mall coupons alongside your styling session',
    ],
    ctaLabel: 'Find Your Personal Stylist',
    ctaTo: '/personal-stylists',
  },
  {
    id: 'stylists',
    tabLabel: 'For Personal Stylists',
    icon: Sparkles,
    eyebrow: 'STYLIST STUDIO',
    title: 'Turn styling talent into an independent, structured practice.',
    description:
      'Showcase your fashion specialties, set weekly availability across your favourite malls, and manage bookings and client reviews in one place.',
    image: '/assets/images/stylist-community-hero.jpg',
    alt: 'Personal fashion stylist adjusting an outfit for a client in a sunlit atelier',
    points: [
      'Publish verified expertise tags, lookbooks, and clear session packages',
      'Manage weekly schedules, alternative slot proposals, and vacation mode',
      'Build reputation through authenticated post-session reviews',
    ],
    ctaLabel: 'Explore Stylist Program',
    ctaTo: '/for-personal-stylists',
  },
  {
    id: 'partners',
    tabLabel: 'For Malls & Brands',
    icon: Store,
    eyebrow: 'RETAIL PARTNERSHIPS',
    title: 'Welcome high-intent shoppers with stylist-led store discovery.',
    description:
      'Connect shopping malls, fashion labels, and flagship stores with Zorevi shoppers through featured offers, stylist timings, and campaigns.',
    image: '/assets/images/partner-hero-mall.jpg',
    alt: 'Customers and stylists meeting inside a multi-level modern shopping mall',
    points: [
      'Highlight participating retail stores inside curated Fashion Hubs',
      'Publish verified offers, festival campaigns, and exclusive customer codes',
      'Showcase on-site stylist availability timings to drive footfall',
    ],
    ctaLabel: 'Become a Partner',
    ctaTo: '/partners',
  },
];

const OCCASIONS = [
  {
    id: 'bridal',
    label: 'Wedding & Bridal',
    headline: 'Cohesive bridal trousseaus, family ensembles & ceremonial fits.',
    copy:
      'Coordinate multi-event silhouettes, fabric textures, jewellery pairings, and family palettes without visiting dozens of mismatched stores.',
    tags: ['Bridal Trousseau', 'Groom Sherwanis', 'Family Coordination'],
    image: '/assets/images/hero-exp-wedding-sherwani.jpg',
    alt: 'Stylist assisting a groom and family selecting embroidered wedding sherwani and saree',
  },
  {
    id: 'festive',
    label: 'Festive & Ethnic',
    headline: 'Contemporary drapes, handloom edits & celebration-ready styling.',
    copy:
      'Balance heritage craft with modern comfort so every sangeet, puja, or festive gathering feels natural and distinctively yours.',
    tags: ['Festive Wear', 'Pastel Organza', 'Handloom Drapes'],
    image: '/assets/images/hero-personal-stylist.jpg',
    alt: 'Fashion stylist adjusting a soft lilac festive outfit with a smiling shopper',
  },
  {
    id: 'work',
    label: 'Work & Tailored',
    headline: 'Sharp capsule wardrobes built for leadership & everyday confidence.',
    copy:
      'Refine versatile blazers, crisp shirts, footwear pairings, and mix-and-match separates across modern brand stores.',
    tags: ['Capsule Wardrobes', 'Executive Tailoring', 'Smart Casual'],
    image: '/assets/images/stylist-editorial-2.jpg',
    alt: 'Personal stylist in a crisp tailored wool blazer inside a menswear boutique',
  },
  {
    id: 'resort',
    label: 'Weekend & Resort',
    headline: 'Breezy travel edits, brunch silhouettes & effortless holiday looks.',
    copy:
      'Pack lighter and look cohesive with breathable fabrics, resort prints, and versatile accessories matched to your itinerary.',
    tags: ['Holiday Wardrobe', 'Resort Linen', 'Casual Styling'],
    image: '/assets/images/how-step-4.jpg',
    alt: 'Stylist and client picking breathable resort shirts inside a sunny store',
  },
];

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Discover & Filter',
    text: 'Browse verified personal stylists by city, fashion specialty, rating, and budget.',
    note: 'Compare specialties, reviews & meeting hubs side by side.',
    image: '/assets/images/how-step-1.jpg',
    alt: 'Customer browsing stylist profiles on smartphone',
  },
  {
    number: '02',
    title: 'Pick Slot & Destination',
    text: 'Select a date, live time slot, and preferred shopping mall or partner store.',
    note: 'Lock your booking with transparent 30% advance checkout.',
    image: '/assets/images/how-step-2.jpg',
    alt: 'Curated moodboard tablet on marble beside pastel swatches',
  },
  {
    number: '03',
    title: 'Meet & Style In Person',
    text: 'Walk stores together with tailored outfit picks aligned to fit and occasion.',
    note: 'Save hours of guesswork with focused try-on curation.',
    image: '/assets/images/how-step-3.jpg',
    alt: 'Personal stylist presenting curated looks inside a fashion boutique',
  },
  {
    number: '04',
    title: 'Shop With Privileges',
    text: 'Apply available mall or brand offers and leave with pieces you genuinely love.',
    note: 'Rate your session to help future Zorevi shoppers.',
    image: '/assets/images/how-step-4.jpg',
    alt: 'Happy customer reviewing vacation outfits with personal stylist',
  },
];

export default function AboutPage() {
  usePageMeta({
    title: 'About Zorevi — Personal Fashion Styling Marketplace',
    description:
      'Discover how Zorevi connects shoppers with verified personal fashion stylists, premier malls, brand stores, and exclusive styling privileges.',
  });

  const heroRef = useRef(null);
  const [activePillarId, setActivePillarId] = useState(PILLARS[0].id);
  const [activeEcosystemId, setActiveEcosystemId] = useState(ECOSYSTEMS[0].id);
  const [activeOccasionId, setActiveOccasionId] = useState(OCCASIONS[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [autoPlaySteps, setAutoPlaySteps] = useState(true);

  const selectedPillar = PILLARS.find((p) => p.id === activePillarId) || PILLARS[0];
  const selectedEcosystem = ECOSYSTEMS.find((e) => e.id === activeEcosystemId) || ECOSYSTEMS[0];
  const selectedOccasion = OCCASIONS.find((o) => o.id === activeOccasionId) || OCCASIONS[0];
  const selectedStep = JOURNEY_STEPS[activeStepIndex] || JOURNEY_STEPS[0];

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setAutoPlaySteps(false);
      return undefined;
    }

    let frameId = 0;
    const resetParallax = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      hero.style.setProperty('--abx', '0px');
      hero.style.setProperty('--aby', '0px');
    };

    const handleMove = (event) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) {
        resetParallax();
        return;
      }
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        hero.style.setProperty('--abx', `${(nx * 10).toFixed(2)}px`);
        hero.style.setProperty('--aby', `${(ny * 8).toFixed(2)}px`);
        frameId = 0;
      });
    };

    hero.addEventListener('pointermove', handleMove, { passive: true });
    hero.addEventListener('pointerleave', resetParallax);
    return () => {
      hero.removeEventListener('pointermove', handleMove);
      hero.removeEventListener('pointerleave', resetParallax);
      resetParallax();
    };
  }, []);

  useEffect(() => {
    if (!autoPlaySteps || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % JOURNEY_STEPS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoPlaySteps]);

  const handleEcosystemKeyDown = (event) => {
    const idx = ECOSYSTEMS.findIndex((item) => item.id === activeEcosystemId);
    let next = idx;
    if (event.key === 'ArrowRight') next = (idx + 1) % ECOSYSTEMS.length;
    else if (event.key === 'ArrowLeft') next = (idx - 1 + ECOSYSTEMS.length) % ECOSYSTEMS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = ECOSYSTEMS.length - 1;
    else return;

    event.preventDefault();
    const target = ECOSYSTEMS[next];
    setActiveEcosystemId(target.id);
    document.getElementById(`about-eco-tab-${target.id}`)?.focus();
  };

  const stepProgress = ((activeStepIndex + 1) / JOURNEY_STEPS.length) * 100;

  return (
    <main className="about-page">
      {/* ============================================================
          1. EDITORIAL HERO SECTION WITH INTERACTIVE PARALLAX
         ============================================================ */}
      <section ref={heroRef} className="about-hero" aria-labelledby="about-hero-title">
        <div className="about-hero__ambience" aria-hidden="true">
          <span className="about-hero__orb about-hero__orb--one" />
          <span className="about-hero__orb about-hero__orb--two" />
          <span className="about-hero__sparkle about-hero__sparkle--one">
            <Sparkles size={15} />
          </span>
          <span className="about-hero__sparkle about-hero__sparkle--two">
            <Sparkles size={12} />
          </span>
          <svg className="about-hero__wave" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <defs>
              <linearGradient id="aboutHeroWave" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(168, 85, 247, 0.2)" />
                <stop offset="50%" stopColor="rgba(220, 203, 250, 0.45)" />
                <stop offset="100%" stopColor="rgba(129, 59, 193, 0.22)" />
              </linearGradient>
            </defs>
            <path
              fill="url(#aboutHeroWave)"
              d="M0,48 C340,108 720,12 1080,62 C1260,86 1350,68 1440,44 L1440,120 L0,120 Z"
            />
            <path
              fill="#ffffff"
              d="M0,80 C380,118 760,28 1120,78 C1280,98 1370,84 1440,70 L1440,120 L0,120 Z"
            />
          </svg>
        </div>

        <div className="about-container about-hero__inner">
          <div className="about-hero__copy">
            <p className="about-hero__eyebrow">
              <Sparkles size={14} aria-hidden="true" /> ABOUT ZOREVI · PERSONAL STYLING PLATFORM
            </p>
            <h1 id="about-hero-title">
              Your Personal Stylist.{' '}
              <span className="about-hero__accent">Your Shopping Experience.</span>
            </h1>
            <p className="about-hero__lead">
              Zorevi connects shoppers with verified personal fashion stylists and helps you discover premier shopping malls, flagship brand stores, exclusive privileges, and effortless personalized styling.
            </p>

            <div className="about-hero__actions">
              <Link to="/personal-stylists" className="about-btn about-btn--primary">
                <span>Find Your Personal Stylist</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/explore/fashion-hubs" className="about-btn about-btn--secondary">
                <MapPin size={16} aria-hidden="true" />
                <span>Explore Fashion Hubs</span>
              </Link>
            </div>
          </div>

          <div className="about-hero__visual">
            <div className="about-hero__frame">
              <img
                src="/assets/images/about-zorevi-atelier.jpg"
                alt="Zorevi personal stylist sharing pastel fabric swatches and lookbook options with a shopper in a sunlit mall boutique lounge"
                loading="eager"
              />
            </div>

            <div className="about-hero__float about-hero__float--top">
              <span className="about-hero__float-icon" aria-hidden="true">
                <ShieldCheck size={18} />
              </span>
              <span>
                <strong>Verified Stylists</strong>
                <small>Portfolio &amp; credential checked</small>
              </span>
            </div>

            <div className="about-hero__float about-hero__float--bottom">
              <span className="about-hero__float-icon" aria-hidden="true">
                <Tag size={18} />
              </span>
              <span>
                <strong>Malls &amp; Partner Stores</strong>
                <small>Stylist-guided store discovery</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          2. INTERACTIVE 4-PILLAR PHILOSOPHY EXPLORER
         ============================================================ */}
      <RevealSection as="section" className="about-section" aria-labelledby="about-pillars-title">
        <div className="about-container">
          <header className="about-centered-head">
            <div className="about-kicker-rule">
              <span aria-hidden="true" />
              <p>Why Zorevi Exists</p>
              <span aria-hidden="true" />
            </div>
            <h2 id="about-pillars-title">
              Shopping Should Feel <span>Personal, Not Overwhelming.</span>
            </h2>
          </header>

          <div className="about-pillars__grid" role="tablist" aria-label="Zorevi core pillars">
            {PILLARS.map(({ id, icon: Icon, title, short }, index) => {
              const isSelected = activePillarId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`about-pillar-tab-${id}`}
                  aria-selected={isSelected}
                  aria-controls="about-pillar-spotlight"
                  className={`about-pillar-card ${isSelected ? 'is-active' : ''}`}
                  style={{ '--card-delay': `${index * 70}ms` }}
                  onClick={() => setActivePillarId(id)}
                >
                  <span className="about-pillar-card__icon" aria-hidden="true">
                    <Icon size={21} />
                  </span>
                  <h3>{title}</h3>
                  <p>{short}</p>
                  <span className="about-pillar-card__hint">
                    Explore pillar <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id="about-pillar-spotlight"
            className="about-pillar-spotlight"
            role="tabpanel"
            aria-labelledby={`about-pillar-tab-${selectedPillar.id}`}
            key={selectedPillar.id}
          >
            <div className="about-pillar-spotlight__copy">
              <p className="discovery-eyebrow">{selectedPillar.eyebrow}</p>
              <h3>{selectedPillar.title}</h3>
              <p>{selectedPillar.detail}</p>
              <Link to={selectedPillar.ctaTo} className="about-text-link">
                {selectedPillar.ctaLabel} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <ul className="about-pillar-spotlight__list">
              {selectedPillar.highlights.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          3. THREE CONNECTED ECOSYSTEMS — INTERACTIVE TABS
         ============================================================ */}
      <RevealSection as="section" className="about-section about-section--tinted" aria-labelledby="about-eco-title">
        <div className="about-container">
          <div className="about-section-row">
            <div>
              <p className="discovery-eyebrow">THREE CONNECTED ECOSYSTEMS</p>
              <h2 id="about-eco-title">Customers, Personal Stylists &amp; Retail Partners</h2>
            </div>
            <div
              className="about-eco-tabs"
              role="tablist"
              aria-label="Explore Zorevi ecosystems"
              onKeyDown={handleEcosystemKeyDown}
            >
              {ECOSYSTEMS.map(({ id, tabLabel, icon: Icon }) => {
                const isSelected = activeEcosystemId === id;
                return (
                  <button
                    key={id}
                    id={`about-eco-tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls="about-eco-panel"
                    tabIndex={isSelected ? 0 : -1}
                    className={`about-eco-tab ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setActiveEcosystemId(id)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            id="about-eco-panel"
            className="about-eco-panel"
            role="tabpanel"
            aria-labelledby={`about-eco-tab-${selectedEcosystem.id}`}
          >
            <div className="about-eco-panel__content" key={selectedEcosystem.id}>
              <p className="discovery-eyebrow">{selectedEcosystem.eyebrow}</p>
              <h3>{selectedEcosystem.title}</h3>
              <p>{selectedEcosystem.description}</p>
              <ul>
                {selectedEcosystem.points.map((point) => (
                  <li key={point}>
                    <BadgeCheck size={17} aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="about-eco-panel__cta">
                <Link to={selectedEcosystem.ctaTo} className="about-btn about-btn--primary">
                  <span>{selectedEcosystem.ctaLabel}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="about-eco-panel__media">
              {ECOSYSTEMS.map((eco) => (
                <img
                  key={eco.id}
                  src={eco.image}
                  alt={eco.alt}
                  className={eco.id === activeEcosystemId ? 'is-visible' : ''}
                  aria-hidden={eco.id !== activeEcosystemId}
                  loading="eager"
                />
              ))}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          4. INTERACTIVE OCCASION STYLING LOOKBOOK
         ============================================================ */}
      <RevealSection as="section" className="about-section" aria-labelledby="about-occasions-title">
        <div className="about-container">
          <header className="about-centered-head">
            <div className="about-kicker-rule">
              <span aria-hidden="true" />
              <p>Curated Wardrobe Moments</p>
              <span aria-hidden="true" />
            </div>
            <h2 id="about-occasions-title">
              Tailored Guidance Across <span>Every Occasion.</span>
            </h2>
          </header>

          <div className="about-occasion-pills" role="tablist" aria-label="Select styling occasion">
            {OCCASIONS.map((occ) => (
              <button
                key={occ.id}
                type="button"
                role="tab"
                aria-selected={activeOccasionId === occ.id}
                className={`about-occasion-pill ${activeOccasionId === occ.id ? 'is-active' : ''}`}
                onClick={() => setActiveOccasionId(occ.id)}
              >
                {occ.label}
              </button>
            ))}
          </div>

          <div className="about-occasion-stage">
            <div className="about-occasion-stage__visual">
              {OCCASIONS.map((occ) => (
                <img
                  key={occ.id}
                  src={occ.image}
                  alt={occ.alt}
                  className={occ.id === activeOccasionId ? 'is-visible' : ''}
                  aria-hidden={occ.id !== activeOccasionId}
                  loading="eager"
                />
              ))}
            </div>

            <div className="about-occasion-stage__copy" key={selectedOccasion.id}>
              <span className="about-occasion-stage__chip">{selectedOccasion.label}</span>
              <h3>{selectedOccasion.headline}</h3>
              <p>{selectedOccasion.copy}</p>
              <div className="about-occasion-stage__tags">
                {selectedOccasion.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <Link to="/personal-stylists" className="about-btn about-btn--primary">
                <span>Explore {selectedOccasion.label} Stylists</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          5. INTERACTIVE FOUR-STEP FLOW TIMELINE
         ============================================================ */}
      <RevealSection as="section" className="about-section about-section--lavender" aria-labelledby="about-flow-title">
        <div className="about-container">
          <div className="about-section-row">
            <div>
              <p className="discovery-eyebrow">HOW YOUR JOURNEY FLOWS</p>
              <h2 id="about-flow-title">From Discovery to Checkout in Four Steps</h2>
            </div>
            <button
              type="button"
              className="about-autoplay-btn"
              onClick={() => setAutoPlaySteps((prev) => !prev)}
              aria-pressed={!autoPlaySteps}
            >
              {autoPlaySteps ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              <span>{autoPlaySteps ? 'Pause Flow' : 'Auto Preview'}</span>
            </button>
          </div>

          <div className="about-flow__track" aria-hidden="true">
            <span className="about-flow__track-fill" style={{ width: `${stepProgress}%` }} />
          </div>

          <ol className="about-flow__grid">
            {JOURNEY_STEPS.map((step, index) => {
              const isActive = activeStepIndex === index;
              return (
                <li key={step.number} className={`about-flow__item ${isActive ? 'is-active' : ''}`}>
                  <button
                    type="button"
                    className="about-flow__trigger"
                    onClick={() => {
                      setAutoPlaySteps(false);
                      setActiveStepIndex(index);
                    }}
                    aria-pressed={isActive}
                  >
                    <div className="about-flow__circle-wrap">
                      <span className="about-flow__num">{step.number}</span>
                      <div className="about-flow__circle">
                        <img src={step.image} alt={step.alt} loading="eager" />
                      </div>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="about-flow__spotlight" key={selectedStep.number}>
            <CalendarDays size={18} aria-hidden="true" />
            <p>
              <strong>Step {selectedStep.number} — {selectedStep.title}:</strong> {selectedStep.note}
            </p>
            <Link to="/how-it-works" className="about-text-link">
              Full Walkthrough <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          6. FINAL ECOSYSTEM CTA CAPSULE
         ============================================================ */}
      <RevealSection as="section" className="about-section" aria-labelledby="about-final-title">
        <div className="about-container">
          <div className="about-final-banner">
            <span className="about-final-banner__mark" aria-hidden="true">
              <Crown size={28} />
            </span>
            <div className="about-final-banner__copy">
              <h2 id="about-final-title">Ready to Experience Shopping Made Personal?</h2>
              <p>
                Book your personal fashion stylist, explore nearby shopping hubs, or partner your brand or retail store with Zorevi.
              </p>
            </div>
            <div className="about-final-banner__actions">
              <Link to="/personal-stylists" className="about-final-banner__btn">
                <span>Find Your Personal Stylist</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/partners" className="about-final-banner__link">
                Become a Partner
              </Link>
              <Link to="/contact" className="about-final-banner__link">
                Contact Us
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>
    </main>
  );
}
