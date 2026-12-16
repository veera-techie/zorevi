import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BriefcaseBusiness,
  Calendar, CalendarDays, ChevronDown, Crown, Gem, Lock,
  MapPin, ShieldCheck, Sparkles, Star, TrendingUp, Users,
} from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import { RevealSection } from '../../../components/common/MotionPrimitives';
import './ForDesignersPage.css';

const heroBenefits = [
  {
    icon: Calendar,
    title: 'Flexible Calendar',
    subtitle: 'Control your availability.',
  },
  {
    icon: TrendingUp,
    title: 'Grow Your Career',
    subtitle: 'Build your professional presence.',
  },
  {
    icon: Gem,
    title: 'Premium Clients',
    subtitle: 'Connect with style seekers.',
  },
];

const whyJoinCards = [
  {
    icon: Users,
    title: 'Connect With Shoppers',
    text: 'Reach customers looking for professional fashion guidance.',
  },
  {
    icon: Gem,
    title: 'Grow Your Portfolio',
    text: 'Showcase your expertise, specialties and style.',
  },
  {
    icon: CalendarDays,
    title: 'Manage Your Schedule',
    text: 'Control your availability and booking slots.',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Build Your Business',
    text: 'Develop your personal styling presence through Zorevi.',
  },
];

const showcaseOptions = [
  {
    id: 'profile',
    label: 'Stylist Profile & Discovery',
    title: 'Get discovered by high-intent shoppers.',
    description:
      'Build a verified Personal Stylist profile featuring your specialties, experience, pricing, reviews, and meeting locations.',
    image: '/assets/images/stylist-editorial-1.jpg',
    alt: 'Personal stylist smiling in a bright contemporary fashion boutique',
    icon: Sparkles,
    details: [
      'Highlight Wedding, Festive, Corporate, Ethnic & Western specialties',
      'Display verified badges, ratings, and published client reviews',
      'Appear in city-based and occasion-based customer searches',
    ],
  },
  {
    id: 'locations',
    label: 'Malls & Meeting Spots',
    title: 'Style clients where they love to shop.',
    description:
      'Link your profile to premier shopping malls, partner brand stores, or your studio atelier so customers know exactly where you meet.',
    image: '/assets/images/how-step-3.jpg',
    alt: 'Personal stylist advising a client inside a fashion store',
    icon: MapPin,
    details: [
      'Host sessions at top malls like Inorbit, Sarath City, or GVK One',
      'Configure preferred store locations and meeting lounges',
      'Offer in-person mall shopping or 1:1 styling consultations',
    ],
  },
  {
    id: 'studio',
    label: 'Availability, Bookings & Earnings',
    title: 'Manage your calendar & payouts in one studio.',
    description:
      'Control weekly schedules, respond to booking requests, track 30% advance and 70% completion payouts, and grow your client reviews.',
    image: '/assets/images/stylist-editorial-2.jpg',
    alt: 'Personal stylist in a menswear boutique',
    icon: BriefcaseBusiness,
    details: [
      'Set weekly working hours, exceptions, and vacation mode',
      'Accept, decline, or propose alternative slots for booking requests',
      'Track earnings, completed sessions, and customer feedback',
    ],
  },
];

const journeySteps = [
  {
    number: '01',
    title: 'Apply',
    text: 'Submit your personal stylist application.',
    image: '/assets/images/how-step-1.jpg',
    alt: 'Stylist preparing an online application on a phone in a cafe',
  },
  {
    number: '02',
    title: 'Get Verified',
    text: 'Complete the verification process.',
    image: '/assets/images/how-step-2.jpg',
    alt: 'Curated moodboard and styling credentials arranged on marble',
  },
  {
    number: '03',
    title: 'Set Up Your Profile',
    text: 'Add your expertise, specialties and availability.',
    image: '/assets/images/how-step-3.jpg',
    alt: 'Personal stylist preparing curated outfit recommendations inside a store',
  },
  {
    number: '04',
    title: 'Start Styling',
    text: 'Connect with shoppers and manage your sessions.',
    image: '/assets/images/how-step-4.jpg',
    alt: 'Personal stylist guiding a shopper through curated looks in a boutique',
  },
];

const faqs = [
  {
    question: 'Who can join Zorevi as a Personal Stylist?',
    answer:
      'Certified personal stylists, fashion consultants, wardrobe curators, and independent personal stylists experienced in personal shopping, bridal, ethnic, menswear, or everyday styling can apply.',
  },
  {
    question: 'How is this different from Become a Partner?',
    answer:
      'For Personal Stylists is strictly for individual fashion stylists joining Zorevi to take client bookings. Shopping malls, fashion brands, and retail stores should use the Become a Partner page (/partners).',
  },
  {
    question: 'How do customers discover and book me?',
    answer:
      'Approved stylists appear in Personal Stylists Near You and Shopping Destination pages. Customers select a service, date, time slot, and meeting location to submit a booking request.',
  },
  {
    question: 'How do availability, bookings, and earnings work?',
    answer:
      'Inside the Stylist Dashboard, you manage weekly availability, accept or propose alternate slots, message booked customers, and monitor payouts and client reviews.',
  },
];

export default function ForDesignersPage() {
  usePageMeta({
    title: 'For Personal Stylists — Join Zorevi',
    description:
      'Turn your passion for fashion into your profession. Join Zorevi as a verified Personal Stylist, manage availability, and style shoppers.',
  });

  const [activeShowcase, setActiveShowcase] = useState(showcaseOptions[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const heroRef = useRef(null);

  const selectedShowcase =
    showcaseOptions.find((option) => option.id === activeShowcase) || showcaseOptions[0];

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId = 0;
    const resetVars = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      hero.style.setProperty('--shx', '0px');
      hero.style.setProperty('--shy', '0px');
    };

    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) {
        resetVars();
        return;
      }
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        hero.style.setProperty('--shx', `${(nx * 10).toFixed(2)}px`);
        hero.style.setProperty('--shy', `${(ny * 8).toFixed(2)}px`);
        frameId = 0;
      });
    };

    hero.addEventListener('pointermove', handlePointerMove, { passive: true });
    hero.addEventListener('pointerleave', resetVars);
    return () => {
      hero.removeEventListener('pointermove', handlePointerMove);
      hero.removeEventListener('pointerleave', resetVars);
      resetVars();
    };
  }, []);

  const handleTabKeyDown = (event) => {
    const currentIndex = showcaseOptions.findIndex((option) => option.id === activeShowcase);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % showcaseOptions.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + showcaseOptions.length) % showcaseOptions.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = showcaseOptions.length - 1;
    else return;

    event.preventDefault();
    const nextOption = showcaseOptions[nextIndex];
    setActiveShowcase(nextOption.id);
    document.getElementById(`stylist-showcase-tab-${nextOption.id}`)?.focus();
  };

  return (
    <main className="stylist-landing">
      {/* ============================================================
          1. FULL-BLEED EDITORIAL STYLIST HERO
         ============================================================ */}
      <section ref={heroRef} className="stylist-hero" aria-labelledby="stylist-hero-title">
        <div className="stylist-hero__ambience" aria-hidden="true">
          <span className="stylist-hero__orb stylist-hero__orb--one" />
          <span className="stylist-hero__orb stylist-hero__orb--two" />
          <span className="stylist-hero__sparkle stylist-hero__sparkle--one">
            <Sparkles size={16} />
          </span>
          <span className="stylist-hero__sparkle stylist-hero__sparkle--two">
            <Sparkles size={13} />
          </span>
          <svg
            className="stylist-hero__wave"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="stylistWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(168, 85, 247, 0.2)" />
                <stop offset="50%" stopColor="rgba(220, 203, 250, 0.45)" />
                <stop offset="100%" stopColor="rgba(129, 59, 193, 0.24)" />
              </linearGradient>
            </defs>
            <path
              fill="url(#stylistWaveGrad)"
              d="M0,44 C320,108 680,6 1040,56 C1220,82 1340,64 1440,38 L1440,120 L0,120 Z"
            />
            <path
              fill="#ffffff"
              d="M0,76 C360,118 760,26 1120,76 C1270,96 1370,84 1440,68 L1440,120 L0,120 Z"
            />
          </svg>
        </div>

        <div className="stylist-hero__inner">
          <div className="stylist-hero__copy">
            <div className="stylist-hero__badge">
              <Star size={14} aria-hidden="true" />
              <span>Join the Zorevi Stylist Community</span>
            </div>

            <h1 id="stylist-hero-title">
              Turn Your Passion{' '}
              <br />
              for Fashion Into{' '}
              <span className="stylist-hero__headline-accent">Your Profession.</span>
            </h1>

            <p className="stylist-hero__lead">
              Connect with shoppers, showcase your styling expertise, and create exceptional shopping experiences with Zorevi.
            </p>

            <div className="stylist-hero__actions">
              <Link to="/personal-stylist/apply" className="stylist-btn stylist-btn--primary">
                <span>Apply as Personal Stylist</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/personal-stylist/login" className="stylist-btn stylist-btn--secondary">
                <Lock size={15} aria-hidden="true" />
                <span>Stylist Sign In</span>
              </Link>
            </div>

            <div className="stylist-hero__trust">
              <span className="stylist-hero__trust-badge">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Verified Stylist Review Before Launch</span>
              </span>
              <Link to="/personal-stylist/application-status" className="stylist-hero__status-link">
                Track Application Status <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="stylist-hero__visual">
            <div className="stylist-hero__image-frame">
              <img
                src="/assets/images/stylist-community-hero.jpg"
                alt="Personal stylist assisting a client trying on a pastel lilac outfit in a luxury boutique"
                loading="eager"
              />
            </div>

            <div className="stylist-hero__benefit-stack" aria-label="Stylist studio highlights">
              {heroBenefits.map(({ icon: Icon, title, subtitle }, index) => (
                <div
                  className="stylist-hero__float-card"
                  style={{ '--float-delay': `${index * 1.1}s` }}
                  key={title}
                >
                  <span className="stylist-hero__float-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{subtitle}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          2. WHY JOIN ZOREVI — 4 BENEFIT CARDS
         ============================================================ */}
      <RevealSection as="section" className="stylist-why" id="stylist-benefits" aria-labelledby="stylist-why-title">
        <div className="stylist-section-container">
          <header className="stylist-centered-header">
            <div className="stylist-kicker-rule">
              <span aria-hidden="true" />
              <p>Why Join Zorevi</p>
              <span aria-hidden="true" />
            </div>
            <h2 id="stylist-why-title">
              Your Styling Talent Deserves a <span>Bigger Stage.</span>
            </h2>
          </header>

          <div className="stylist-why__grid">
            {whyJoinCards.map(({ icon: Icon, title, text }, index) => (
              <RevealSection
                as="article"
                key={title}
                className="stylist-why__card"
                delay={index * 85}
              >
                <span className="stylist-why__icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </RevealSection>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          3. YOUR JOURNEY WITH ZOREVI — 4 STEP TIMELINE
         ============================================================ */}
      <RevealSection as="section" className="stylist-journey" aria-labelledby="stylist-journey-title">
        <div className="stylist-section-container">
          <header className="stylist-centered-header">
            <div className="stylist-kicker-rule">
              <span aria-hidden="true" />
              <p>Your Journey With Zorevi</p>
              <span aria-hidden="true" />
            </div>
            <h2 id="stylist-journey-title">Simple Steps to Start Styling</h2>
          </header>

          <ol className="stylist-journey__steps">
            {journeySteps.map((step, index) => {
              const isActive = activeStepIndex === index;
              return (
                <li
                  key={step.number}
                  className={`stylist-journey__step ${isActive ? 'is-active' : ''}`}
                  style={{ '--step-delay': `${index * 95}ms` }}
                  onMouseEnter={() => setActiveStepIndex(index)}
                  onFocus={() => setActiveStepIndex(index)}
                >
                  <button
                    type="button"
                    className="stylist-journey__step-trigger"
                    onClick={() => setActiveStepIndex(index)}
                    aria-pressed={isActive}
                  >
                    <div className="stylist-journey__media-wrap">
                      <span className="stylist-journey__num">{step.number}</span>
                      <div className="stylist-journey__circle">
                        <img src={step.image} alt={step.alt} loading="lazy" />
                      </div>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </button>
                  {index < journeySteps.length - 1 && (
                    <span className="stylist-journey__arrow" aria-hidden="true">
                      <ArrowRight size={20} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          <div className="stylist-review-callout">
            <ShieldCheck size={20} aria-hidden="true" />
            <p>
              <strong>Reviewed for quality &amp; trust.</strong> Every Personal Stylist application is reviewed by our verification team before profile discovery and customer booking access go live.
            </p>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          4. INTERACTIVE STYLIST STUDIO SHOWCASE
         ============================================================ */}
      <RevealSection as="section" className="stylist-showcase-section" aria-labelledby="stylist-studio-title">
        <div className="stylist-section-container">
          <div className="stylist-section-heading">
            <div>
              <p className="discovery-eyebrow">BUILT FOR PERSONAL STYLISTS</p>
              <h2 id="stylist-studio-title">Everything you need to run your styling sessions.</h2>
            </div>
            <p>Explore how profiles, mall meeting locations, and the Stylist Studio work together.</p>
          </div>

          <div className="designer-showcase">
            <div
              className="designer-showcase__tabs"
              role="tablist"
              aria-label="Explore personal stylist features"
              onKeyDown={handleTabKeyDown}
            >
              {showcaseOptions.map(({ id, label, icon: Icon }) => (
                <button
                  type="button"
                  role="tab"
                  id={`stylist-showcase-tab-${id}`}
                  aria-selected={activeShowcase === id}
                  aria-controls="stylist-showcase-panel"
                  tabIndex={activeShowcase === id ? 0 : -1}
                  className={`designer-showcase__tab ${activeShowcase === id ? 'is-active' : ''}`}
                  key={id}
                  onClick={() => setActiveShowcase(id)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  <ArrowUpRight size={15} className="designer-showcase__tab-arrow" />
                </button>
              ))}
            </div>

            <div
              className="designer-showcase__panel"
              role="tabpanel"
              id="stylist-showcase-panel"
              aria-labelledby={`stylist-showcase-tab-${selectedShowcase.id}`}
              tabIndex="0"
            >
              <div className="designer-showcase__content">
                <p className="discovery-eyebrow">THE STYLIST EXPERIENCE</p>
                <h3>{selectedShowcase.title}</h3>
                <p>{selectedShowcase.description}</p>
                <ul>
                  {selectedShowcase.details.map((detail) => (
                    <li key={detail}>
                      <BadgeCheck size={16} aria-hidden="true" /> {detail}
                    </li>
                  ))}
                </ul>
                <Link to="/personal-stylist/apply" className="designer-text-link">
                  Start Stylist Application <ArrowRight size={15} />
                </Link>
              </div>
              <div className="designer-showcase__visual">
                <img src={selectedShowcase.image} alt={selectedShowcase.alt} loading="lazy" />
                <span>
                  <Star size={14} aria-hidden="true" /> Verified Personal Stylist Studio
                </span>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          5. STYLIST FAQ
         ============================================================ */}
      <RevealSection as="section" className="stylist-faq-section" aria-labelledby="stylist-faq-title">
        <div className="stylist-section-container">
          <div className="designer-faq">
            <div className="designer-faq__intro">
              <p className="discovery-eyebrow">STYLIST FAQ</p>
              <h2 id="stylist-faq-title">Questions &amp; Answers.</h2>
              <p>Already applied? Check your live review status or sign in to your Stylist Studio.</p>
              <div className="stylist-faq__links">
                <Link to="/personal-stylist/application-status" className="designer-text-link">
                  Check application status <ArrowRight size={15} />
                </Link>
                <Link to="/partners" className="designer-text-link">
                  Representing a mall or brand? Visit Partners <ArrowRight size={15} />
                </Link>
              </div>
            </div>
            <div className="designer-faq__items">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <article className={`designer-faq__item ${isOpen ? 'is-open' : ''}`} key={faq.question}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`stylist-faq-panel-${index}`}
                        onClick={() => setOpenFaq(isOpen ? -1 : index)}
                      >
                        {faq.question}
                        <ChevronDown size={18} aria-hidden="true" />
                      </button>
                    </h3>
                    <p id={`stylist-faq-panel-${index}`} hidden={!isOpen}>
                      {faq.answer}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          6. FINAL GRADIENT CTA BANNER
         ============================================================ */}
      <RevealSection as="section" className="stylist-banner-section" aria-labelledby="stylist-final-cta-title">
        <div className="stylist-section-container">
          <div className="stylist-final-banner">
            <span className="stylist-final-banner__crown" aria-hidden="true">
              <Crown size={30} />
            </span>
            <div className="stylist-final-banner__copy">
              <h2 id="stylist-final-cta-title">Ready to Make Your Mark in Fashion?</h2>
              <p>
                Join a growing community of personal stylists and bring your fashion expertise to shoppers.
              </p>
            </div>
            <div className="stylist-final-banner__actions">
              <Link to="/personal-stylist/apply" className="stylist-final-banner__cta">
                <span>Start Your Application</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/personal-stylist/login" className="stylist-final-banner__signin">
                Already a Zorevi Stylist? Sign In
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>
    </main>
  );
}
