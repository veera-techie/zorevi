import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, BriefcaseBusiness,
  Calendar, ChevronDown, DollarSign, Image, MapPin, MessageCircle,
  Palette, ShieldCheck, Sparkles, Star, Users,
} from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import './ForDesignersPage.css';

const showcaseOptions = [
  {
    id: 'profile',
    label: 'Stylist Profile & Discovery',
    title: 'Get discovered by high-intent shoppers.',
    description: 'Build a verified Personal Fashion Stylist profile featuring your specialties, experience, pricing, reviews, and meeting locations.',
    image: '/assets/images/stylist-editorial-1.jpg',
    alt: 'Personal fashion stylist smiling in a bright contemporary fashion boutique',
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
    description: 'Link your profile to premier shopping malls, partner brand stores, or your studio atelier so customers know exactly where you meet.',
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
    description: 'Control weekly schedules, respond to booking requests, track 30% advance and 70% completion payouts, and grow your client reviews.',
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

const applicationSteps = [
  { title: 'Personal & City Details', text: 'Share your contact info, city, and preferred styling hubs.', icon: Users },
  { title: 'Specialties & Pricing', text: 'Select your fashion specialties, experience, and session fee.', icon: Palette },
  { title: 'Portfolio & Verification', text: 'Upload government ID, credentials, and lookbook examples.', icon: Image },
  { title: 'Admin Review & Launch', text: 'Once verified and approved, access your live Stylist Studio.', icon: BadgeCheck },
];

const faqs = [
  {
<<<<<<< HEAD
    question: 'Who can apply to join Zorevi?',
    answer: 'Personal stylists of all genders are welcome to apply. You can describe the people and occasions you serve, including men, women, children, couples and families.',
=======
    question: 'Who can join Zorevi as a Personal Stylist?',
    answer: 'Certified personal stylists, fashion consultants, wardrobe curators, and independent designers experienced in personal shopping, bridal, ethnic, menswear, or everyday styling can apply.',
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
  },
  {
    question: 'How is this different from Become a Partner?',
    answer: 'For Personal Stylists is strictly for individual fashion stylists joining Zorevi to take client bookings. Shopping malls, fashion brands, and retail stores should use the Become a Partner page (/partners).',
  },
  {
    question: 'How do customers discover and book me?',
    answer: 'Approved stylists appear in Personal Stylists Near You and Shopping Destination pages. Customers select a service, date, time slot, and meeting location to submit a booking request.',
  },
  {
    question: 'How do availability, bookings, and earnings work?',
    answer: 'Inside the Stylist Dashboard, you manage weekly availability, accept or propose alternate slots, message booked customers, and monitor payouts and client reviews.',
  },
];

export default function ForDesignersPage() {
  usePageMeta({
    title: 'For Personal Stylists — Join Zorevi',
    description: 'Join Zorevi as a verified Personal Fashion Stylist. Build your profile, set mall meeting locations, manage bookings, and grow your styling practice.',
  });

  const [activeShowcase, setActiveShowcase] = useState(showcaseOptions[0].id);
  const [openFaq, setOpenFaq] = useState(0);
  const selectedShowcase = showcaseOptions.find((option) => option.id === activeShowcase) || showcaseOptions[0];

  const handleTabKeyDown = (event) => {
    const currentIndex = showcaseOptions.findIndex((option) => option.id === activeShowcase);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % showcaseOptions.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + showcaseOptions.length) % showcaseOptions.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = showcaseOptions.length - 1;
    else return;

    event.preventDefault();
    const nextOption = showcaseOptions[nextIndex];
    setActiveShowcase(nextOption.id);
    document.getElementById(`stylist-showcase-tab-${nextOption.id}`)?.focus();
  };

  return (
    <main className="discovery-page public-info-page designer-page">
      <section className="designer-hero" aria-labelledby="stylist-hero-title">
        <div className="designer-hero__copy">
          <div className="designer-hero__kickers">
            <span className="designer-kicker"><Sparkles size={14} /> ZOREVI FOR PERSONAL STYLISTS</span>
            <span className="designer-review-pill"><ShieldCheck size={14} /> Verified before going live</span>
          </div>
          <h1 id="stylist-hero-title">
            Guide every look. Grow your <span>Personal Styling</span> practice.
          </h1>
          <p>
            Join Zorevi to connect with shoppers seeking expert fashion guidance across top shopping malls, partner brand stores, and curated wardrobes.
          </p>
          <div className="designer-hero__actions">
            <Link to="/designer/apply" className="zorevi-btn zorevi-btn--primary">
              Apply as Personal Stylist <ArrowRight size={17} />
            </Link>
            <Link to="/designer/login" className="designer-text-link">
<<<<<<< HEAD
              Personal stylist sign in <ArrowUpRight size={15} />
=======
              Stylist Sign In <ArrowUpRight size={15} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '14px' }}>
            <a className="designer-hero__scroll" href="#stylist-benefits">
              Explore Stylist Benefits <ArrowDown size={15} />
            </a>
            <Link className="designer-hero__scroll" to="/designer/application-status">
              Track Application Status <ArrowRight size={15} />
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            </Link>
          </div>
        </div>

        <div className="designer-hero__art">
          <img
            className="designer-hero__main-image"
            src="/assets/images/stylist-recruitment-hero.jpg"
            alt="Personal fashion stylist holding curated fabric swatches in a modern styling studio"
          />
          <div className="designer-hero__image-tint" />
          <div className="designer-hero__floating-card designer-hero__floating-card--top">
            <span className="designer-hero__floating-icon"><Calendar size={17} /></span>
            <span><strong>Flexible Calendar</strong><small>Control slots &amp; hubs</small></span>
          </div>
          <div className="designer-hero__floating-card designer-hero__floating-card--bottom">
            <div className="designer-hero__mini-avatars" aria-hidden="true">
              <img src="/assets/images/stylist-editorial-1.jpg" alt="" />
              <img src="/assets/images/stylist-editorial-2.jpg" alt="" />
              <img src="/assets/images/stylist-editorial-3.jpg" alt="" />
            </div>
            <span><strong>Verified Stylist Network</strong><small>Transparent payouts &amp; reviews</small></span>
            <DollarSign size={17} aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Key Highlights Strip */}
      <section className="designer-benefits" id="stylist-benefits" aria-labelledby="stylist-benefits-title">
        <div className="designer-section-heading">
          <div>
            <p className="discovery-eyebrow">BUILT FOR PERSONAL STYLISTS</p>
            <h2 id="stylist-benefits-title">Everything you need to run your styling sessions.</h2>
          </div>
<<<<<<< HEAD
          <p>Choose a focus to see how the personal stylist experience is envisioned.</p>
=======
          <p>Explore how profiles, mall meeting locations, and the Stylist Studio work together.</p>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
        </div>

        <div className="designer-showcase">
          <div className="designer-showcase__tabs" role="tablist" aria-label="Explore personal stylist features" onKeyDown={handleTabKeyDown}>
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
<<<<<<< HEAD
              <p className="discovery-eyebrow">The personal stylist experience</p>
=======
              <p className="discovery-eyebrow">THE STYLIST EXPERIENCE</p>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
              <h3>{selectedShowcase.title}</h3>
              <p>{selectedShowcase.description}</p>
              <ul>
                {selectedShowcase.details.map((detail) => (
                  <li key={detail}><BadgeCheck size={16} aria-hidden="true" /> {detail}</li>
                ))}
              </ul>
              <Link to="/designer/apply" className="designer-text-link">
                Start Stylist Application <ArrowRight size={15} />
              </Link>
            </div>
            <div className="designer-showcase__visual">
              <img src={selectedShowcase.image} alt={selectedShowcase.alt} />
              <span><Star size={14} /> Verified Personal Stylist Studio</span>
            </div>
          </div>
        </div>
      </section>

      <section className="designer-application" aria-labelledby="stylist-application-title">
        <div className="designer-section-heading">
          <div>
            <p className="discovery-eyebrow">HOW STYLIST ONBOARDING WORKS</p>
            <h2 id="stylist-application-title">Four steps to become a Zorevi Personal Stylist.</h2>
          </div>
          <Link to="/designer/apply" className="zorevi-btn zorevi-btn--outline">
            Open Registration Form <ArrowRight size={15} />
          </Link>
        </div>
        <ol className="designer-application__steps">
          {applicationSteps.map(({ title, text, icon: Icon }, index) => (
            <li key={title}>
              <span className="designer-application__step-number">0{index + 1}</span>
              <span className="designer-application__step-icon"><Icon size={19} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="designer-review-callout">
          <ShieldCheck size={21} aria-hidden="true" />
          <p>
            <strong>Reviewed for quality &amp; trust.</strong> Every Personal Stylist application is reviewed by our verification team before profile discovery and customer booking access are activated.
          </p>
        </div>
      </section>

      <section className="designer-faq" aria-labelledby="stylist-faq-title">
        <div className="designer-faq__intro">
          <p className="discovery-eyebrow">STYLIST FAQ</p>
          <h2 id="stylist-faq-title">Questions &amp; Answers.</h2>
          <p>Already applied? Check your live review status or sign in to your Stylist Studio.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
            <Link to="/designer/application-status" className="designer-text-link">Check application status <ArrowRight size={15} /></Link>
            <Link to="/partners" className="designer-text-link">Representing a mall or brand? Visit Partners <ArrowRight size={15} /></Link>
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
                    {faq.question}<ChevronDown size={18} aria-hidden="true" />
                  </button>
                </h3>
                <p id={`stylist-faq-panel-${index}`} hidden={!isOpen}>{faq.answer}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="designer-final-cta" aria-labelledby="stylist-final-cta-title">
        <span className="designer-final-cta__icon"><MessageCircle size={21} /></span>
        <div>
<<<<<<< HEAD
          <p className="discovery-eyebrow">Your next chapter starts here</p>
          <h2 id="designer-final-cta-title">Ready to share what you create?</h2>
          <p>Apply as a personal stylist, or sign in to continue to your studio.</p>
        </div>
        <div className="designer-final-cta__actions">
          <Link to="/designer/apply" className="zorevi-btn zorevi-btn--primary">Apply to join Zorevi <ArrowRight size={16} /></Link>
          <Link to="/designer/login" className="designer-text-link">Personal stylist sign in</Link>
=======
          <p className="discovery-eyebrow">START YOUR JOURNEY</p>
          <h2 id="stylist-final-cta-title">Ready to style shoppers on Zorevi?</h2>
          <p>Submit your Personal Stylist application or sign in to manage bookings, availability, and earnings.</p>
        </div>
        <div className="designer-final-cta__actions">
          <Link to="/designer/apply" className="zorevi-btn zorevi-btn--primary">Apply as Personal Stylist <ArrowRight size={16} /></Link>
          <Link to="/designer/login" className="designer-text-link">Stylist Sign In</Link>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
        </div>
      </section>
    </main>
  );
}
