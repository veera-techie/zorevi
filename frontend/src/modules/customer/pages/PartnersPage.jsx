import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowLeft, ArrowRight, BadgeCheck, BarChart3, Building2,
  CheckCircle2, ChevronDown, ClipboardCheck, Globe, MapPin, Megaphone,
  Search, ShieldCheck, Sparkles, Store, Tag, Ticket, Upload, Users, X,
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import usePageMeta from '../../../hooks/usePageMeta';
import { RevealSection } from '../../../components/common/MotionPrimitives';
import './PartnersPage.css';

const WHO_CAN_PARTNER = [
  {
    id: 'SHOPPING_MALL',
    icon: Building2,
    title: 'Shopping Malls',
    subtitle: 'Destination-wide footfall & stylist lounges',
    image: '/assets/images/mall-dest-1.jpg',
    imageAlt: 'Modern multi-level Indian shopping mall interior illuminated in soft natural light',
    bullets: [
      'Promote mall destinations to high-intent shoppers',
      'Highlight participating fashion & lifestyle stores',
      'Advertise on-site personal stylist availability',
      'Publish mall-wide seasonal & festive promotions',
    ],
  },
  {
    id: 'FASHION_BRAND',
    icon: Sparkles,
    title: 'Fashion Brands',
    subtitle: 'Curated collections & campaign privileges',
    image: '/assets/images/promo-offer-1.jpg',
    imageAlt: 'Fashion customer and personal stylist reviewing curated occasion wear at a brand boutique',
    bullets: [
      'Promote new seasonal & occasion collections',
      'Advertise store-specific offers and privileges',
      'Provide stylist-assisted personalized shopping',
      'Publish exclusive customer coupons & campaigns',
    ],
  },
  {
    id: 'RETAIL_STORE',
    icon: Store,
    title: 'Retail Stores',
    subtitle: 'Local visibility & 1-on-1 wardrobe trials',
    image: '/assets/images/customer-dashboard-mall-interior.jpg',
    imageAlt: 'Contemporary fashion retail boutique interior with curated racks and warm lighting',
    bullets: [
      'Increase neighborhood and mall store visibility',
      'Attract new style-conscious shoppers',
      'Offer personalized 1-on-1 wardrobe consultations',
      'Promote in-store discounts and styling events',
    ],
  },
];

const PARTNERSHIP_STEPS = [
  {
    num: '01',
    title: 'Submit Partnership Request',
    text: 'Share your mall, brand, or retail store profile, city, and styling goals.',
    detail: 'Tell us your retail format, contact details, and how you plan to welcome Zorevi shoppers and stylists in just three quick form steps.',
    highlight: 'Receives instant Reference ID (PRT-...) upon submission',
    image: '/assets/images/mall-dest-2.jpg',
    alt: 'Retail promenade and fashion storefront welcoming shoppers',
  },
  {
    num: '02',
    title: 'Zorevi Reviews Your Application',
    text: 'Our partner team verifies business details and store locations.',
    detail: 'Track live review progress anytime in our Status Tracker as our partnership team validates store details and city coverage.',
    highlight: 'Transparent review notes & live status updates',
    image: '/assets/images/how-step-2.jpg',
    alt: 'Editorial fashion moodboard and curated swatches prepared for verification',
  },
  {
    num: '03',
    title: 'Complete Verification & Onboarding',
    text: 'Confirm meeting points, timings, and partner program setup.',
    detail: 'Align on designated stylist meeting lounges, store check-in touchpoints, and brand visual assets for your city.',
    highlight: 'Smooth store directory & meeting hub alignment',
    image: '/assets/images/how-step-3.jpg',
    alt: 'Personal stylist meeting a shopper at a curated fashion boutique',
  },
  {
    num: '04',
    title: 'Add Stores, Offers & Stylist Availability',
    text: 'Configure active coupons, store directories, and stylist hours.',
    detail: 'Showcase exact stylist floor timings (e.g., 11:00 AM – 6:00 PM), redeemable session offers, and seasonal lookbooks.',
    highlight: 'Structured offers, validity dates & coupon codes',
    image: '/assets/images/promo-offer-2.jpg',
    alt: 'Stylish retail store presentation showcasing seasonal collection offers',
  },
  {
    num: '05',
    title: 'Go Live on Zorevi',
    text: 'Appear across Zorevi discovery, destinations, and offer carousels.',
    detail: 'Get discovered by shoppers searching for verified stylists, wedding & festive shopping hubs, and active brand privileges.',
    highlight: 'Featured across Fashion Hubs, Offers & Landing discovery',
    image: '/assets/images/mall-dest-3.jpg',
    alt: 'Bustling luxury shopping destination featuring fashion outlets and concierge service',
  },
];

const BENEFITS = [
  { icon: Megaphone, title: 'Greater Store Visibility', desc: 'Get featured in Zorevi shopping destination directories and city searches.' },
  { icon: Search, title: 'More Customer Discovery', desc: 'Reach shoppers actively planning weddings, festive, and wardrobe purchases.' },
  { icon: Sparkles, title: 'Personalized Shopping Experiences', desc: 'Pair visitors with verified personal stylists for higher trial satisfaction.' },
  { icon: Users, title: 'Stylist-Assisted Engagement', desc: 'Guide customers to curated outfits across your racks and collections.' },
  { icon: Tag, title: 'Promotional Campaigns', desc: 'Run targeted campaigns on the Zorevi landing page and Offers hub.' },
  { icon: Ticket, title: 'Exclusive Coupons & Offers', desc: 'Distribute redeemable promo codes tied directly to styling sessions.' },
  { icon: Globe, title: 'Brand & Mall Exposure', desc: 'Showcase floor directories, store timings, and flagship highlights.' },
  { icon: BarChart3, title: 'Actionable Insights', desc: 'Track campaign visibility and partnership activity across supported programs.' },
];

const CAMPAIGN_CATEGORIES = [
  { id: 'ALL', label: 'All Formats' },
  { id: 'STYLIST', label: 'Stylist Sessions' },
  { id: 'DISCOUNTS', label: 'Store Discounts' },
  { id: 'SEASONAL', label: 'Mall & Seasonal' },
];

const EXAMPLE_CAMPAIGNS = [
  {
    badge: 'Illustrative Example',
    category: 'STYLIST',
    tag: 'Stylist Available Today',
    brand: 'Inorbit Flagship',
    offer: 'Personal Stylist On-Site · 11 AM – 5 PM',
    detail: 'Walk-in and pre-booked styling lounge for festive and corporate looks.',
    image: '/assets/images/mall-illustrative-01.jpg',
    alt: 'Illustrative fashion boutique display showcasing on-site stylist hours',
  },
  {
    badge: 'Illustrative Example',
    category: 'STYLIST',
    tag: 'Free Styling Consultation',
    brand: 'Weekend Wardrobe Edit',
    offer: 'Complimentary 45-Min Style Session',
    detail: 'Offered with minimum store purchase during weekend brand showcases.',
    image: '/assets/images/promo-offer-1.jpg',
    alt: 'Illustrative weekend wardrobe edit styling session in a boutique',
  },
  {
    badge: 'Illustrative Example',
    category: 'DISCOUNTS',
    tag: 'Discount with Stylist Booking',
    brand: 'Seasonal Collection',
    offer: 'Flat 10% OFF with Zorevi Booking',
    detail: 'Exclusive privilege unlocked when customers book a personal stylist.',
    image: '/assets/images/promo-offer-2.jpg',
    alt: 'Illustrative seasonal collection retail offer presentation',
  },
  {
    badge: 'Illustrative Example',
    category: 'SEASONAL',
    tag: 'Festival Shopping Offer',
    brand: 'Diwali & Wedding Edit',
    offer: '₹1,000 Privilege on Ethnic Wear',
    detail: 'Curated bridal, groom, and family shopping packages across partner stores.',
    image: '/assets/images/promo-offer-3.jpg',
    alt: 'Illustrative festive ethnic wear shopping offer showcase',
  },
  {
    badge: 'Illustrative Example',
    category: 'SEASONAL',
    tag: 'New Collection Promo',
    brand: 'Autumn / Winter Drop',
    offer: 'Early Access + Styling Preview',
    detail: 'Invite Zorevi shoppers to preview newly arrived seasonal lines.',
    image: '/assets/images/mall-illustrative-02.jpg',
    alt: 'Illustrative autumn winter retail drop display',
  },
  {
    badge: 'Illustrative Example',
    category: 'DISCOUNTS',
    tag: 'Exclusive Mall Coupon',
    brand: 'Central Atrium Pass',
    offer: 'Multi-Store Coupon Bundle',
    detail: 'Single redeemable code valid across participating fashion outlets.',
    image: '/assets/images/mall-illustrative-03.jpg',
    alt: 'Illustrative shopping mall multi-store coupon pass preview',
  },
];

const PARTNER_FAQS = [
  { q: 'Who can become a Zorevi partner?', a: 'Shopping malls, national and regional fashion brands, designer boutiques, and multi-brand retail stores can apply to partner with Zorevi.' },
  { q: 'How can a mall join Zorevi?', a: 'Select "Shopping Mall" in the onboarding form below, enter your mall details, city, and designated meeting lounges, and submit your request for review.' },
  { q: 'Can individual fashion brands participate?', a: 'Yes. Standalone flagship stores and mall-based fashion brands can join to feature offers, stylist timings, and seasonal collections.' },
  { q: 'Can stores publish their own offers?', a: 'Once onboarded and verified, approved partners can coordinate promotional offers, discount codes, and validity windows directly with Zorevi.' },
  { q: 'Can we advertise stylist availability?', a: 'Yes. Partners can highlight on-site or scheduled personal stylist availability windows (for example, 11:00 AM – 5:00 PM) on destination and offer cards.' },
  { q: 'How does Zorevi promote our store?', a: 'Active partner promotions appear in the landing page carousel, the dedicated Offers page, and linked Shopping Destination detail pages.' },
  { q: 'How can we update coupons?', a: 'Partners can request coupon updates or expiry extensions through Zorevi partner support and the admin catalog management workflow.' },
  { q: 'How can we track our partnership application?', a: 'After submitting your request, you receive a unique Reference ID (e.g., PRT-2026-...) that you can enter anytime in the Application Status Tracker below.' },
];

const STATUS_LABELS = {
  PENDING_REVIEW: { label: 'Pending Review', tone: 'pending' },
  IN_REVIEW: { label: 'Under Review', tone: 'info' },
  CHANGES_REQUESTED: { label: 'Changes Requested', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  REJECTED: { label: 'Declined', tone: 'danger' },
};

export default function PartnersPage() {
  usePageMeta({
    title: 'Become a Zorevi Partner — Malls, Brands & Retail Stores',
    description: 'Grow your store and attract more shoppers. Partner with Zorevi to promote your shopping mall, fashion brand, or retail store with personal stylist services and exclusive offers.',
  });

  const { addToast } = useApp();
  const heroRef = useRef(null);
  const [formStep, setFormStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [supportingFiles, setSupportingFiles] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeJourneyIdx, setActiveJourneyIdx] = useState(0);
  const [campaignFilter, setCampaignFilter] = useState('ALL');

  const [form, setForm] = useState({
    businessType: 'SHOPPING_MALL',
    businessName: '',
    contactPerson: '',
    businessEmail: '',
    mobileNumber: '',
    city: 'Hyderabad',
    businessAddress: '',
    websiteUrl: '',
    socialHandle: '',
    requirements: '',
    proposedOfferSummary: '',
    stylistTimings: '',
  });

  const [trackRef, setTrackRef] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedStatus, setTrackedStatus] = useState(null);
  const [trackError, setTrackError] = useState('');

  // Subtle GPU-composited cursor parallax in the hero matching Zorevi's editorial pages
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduced || !finePointer) return undefined;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const animate = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      heroEl.style.setProperty('--phx', `${curX.toFixed(2)}px`);
      heroEl.style.setProperty('--phy', `${curY.toFixed(2)}px`);
      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const onPointerMove = (e) => {
      const rect = heroEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetX = nx * 16;
      targetY = ny * 12;
      if (!rafId) rafId = requestAnimationFrame(animate);
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(animate);
    };

    heroEl.addEventListener('pointermove', onPointerMove, { passive: true });
    heroEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      heroEl.removeEventListener('pointermove', onPointerMove);
      heroEl.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const selectPartnerCategory = (businessTypeId) => {
    updateField('businessType', businessTypeId);
    setSubmittedApp(null);
    setFormStep(1);
    const onboardingEl = document.getElementById('onboarding');
    if (onboardingEl) {
      onboardingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const removeSupportingFile = (idxToRemove) => {
    setSupportingFiles((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const handleNextStep = () => {
    if (formStep === 1) {
      if (!form.businessName.trim() || !form.contactPerson.trim() || !form.businessEmail.trim() || !form.mobileNumber.trim()) {
        addToast('Please fill in business name, contact person, email, and mobile number.', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.businessEmail.trim())) {
        addToast('Please enter a valid business email address.', 'error');
        return;
      }
      setFormStep(2);
      return;
    }
    if (formStep === 2) {
      if (!form.city.trim() || !form.businessAddress.trim()) {
        addToast('Please enter city and full business address.', 'error');
        return;
      }
      setFormStep(3);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.requirements.trim()) {
      addToast('Please describe your partnership requirements.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let response;
      if (supportingFiles.length > 0) {
        const fd = new FormData();
        fd.append('application', new Blob([JSON.stringify(form)], { type: 'application/json' }));
        supportingFiles.forEach((file) => fd.append('supportingDocuments', file));
        response = await apiClient.postForm('/partner-applications', fd);
      } else {
        response = await apiClient.post('/partner-applications', form);
      }
      setSubmittedApp(response.data);
      setTrackRef(response.data.applicationId);
      addToast(`Partnership request submitted! Reference ID: ${response.data.applicationId}`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not submit partnership application.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackStatus = async (e) => {
    e.preventDefault();
    const id = trackRef.trim();
    if (!id) {
      setTrackError('Enter your application reference ID (e.g., PRT-2026-...).');
      return;
    }
    setTrackingLoading(true);
    setTrackError('');
    try {
      const { data } = await apiClient.get(`/partner-applications/${encodeURIComponent(id)}`);
      setTrackedStatus(data);
    } catch (error) {
      setTrackedStatus(null);
      setTrackError(error.message || 'Could not find a partnership request with that ID.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const filteredCampaigns = campaignFilter === 'ALL'
    ? EXAMPLE_CAMPAIGNS
    : EXAMPLE_CAMPAIGNS.filter((c) => c.category === campaignFilter);

  const activeJourneyStep = PARTNERSHIP_STEPS[activeJourneyIdx] || PARTNERSHIP_STEPS[0];

  return (
    <main className="partners-page">
      {/* 1. EDITORIAL PARTNER HERO */}
      <section ref={heroRef} className="partners-hero" aria-labelledby="partners-hero-title">
        <div className="partners-hero__ambience" aria-hidden="true">
          <span className="partners-hero__orb partners-hero__orb--one" />
          <span className="partners-hero__orb partners-hero__orb--two" />
          <Sparkles className="partners-hero__sparkle partners-hero__sparkle--one" size={18} />
          <Sparkles className="partners-hero__sparkle partners-hero__sparkle--two" size={14} />
          <svg
            className="partners-hero__wave"
            viewBox="0 0 1440 110"
            preserveAspectRatio="none"
            focusable="false"
          >
            <path
              d="M0,44 C280,104 620,-6 980,58 C1190,94 1340,76 1440,42 L1440,110 L0,110 Z"
              fill="#ffffff"
            />
          </svg>
        </div>

        <div className="partners-container partners-hero__inner">
          <div className="partners-hero__copy">
            <span className="partners-hero__badge">
              <Building2 size={14} aria-hidden="true" /> ZOREVI RETAIL &amp; MALL PARTNERSHIPS
            </span>
            <h1 id="partners-hero-title">
              Grow Your Store. Attract More Shoppers.{' '}
              <span className="partners-hero__accent">Partner with Zorevi.</span>
            </h1>
            <p className="partners-hero__subtitle">
              Connect your shopping destination, fashion brand, or retail store with shoppers looking for guided personal styling and curated in-store experiences.
            </p>

            <div className="partners-hero__actions">
              <a href="#onboarding" className="partners-btn partners-btn--primary">
                Become a Partner <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="#benefits" className="partners-btn partners-btn--outline">
                Explore Partnership Benefits <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="partners-hero__highlights" aria-label="Partnership highlights">
              <span><Building2 size={15} aria-hidden="true" /> Malls, Brands &amp; Boutiques</span>
              <span><Tag size={15} aria-hidden="true" /> Featured Offers Hub</span>
              <span><ShieldCheck size={15} aria-hidden="true" /> Verified Lounge Timings</span>
            </div>
          </div>

          <div className="partners-hero__stage">
            <div className="partners-hero__frame">
              <img
                src="/assets/images/partner-hero-mall.jpg"
                alt="Luxury modern Indian shopping mall atrium with fashion stores, shoppers, and a personal stylist"
                loading="eager"
                decoding="async"
              />
            </div>

            <div className="partners-hero__float partners-hero__float--top">
              <span className="partners-hero__float-icon"><Sparkles size={16} aria-hidden="true" /></span>
              <div>
                <strong>Stylist-Guided Footfall</strong>
                <small>Curated trials &amp; occasion shopping</small>
              </div>
            </div>

            <div className="partners-hero__float partners-hero__float--bottom">
              <span className="partners-hero__float-icon"><MapPin size={16} aria-hidden="true" /></span>
              <div>
                <strong>Malls &amp; Flagship Lounges</strong>
                <small>Featured across Fashion Hubs &amp; Offers</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHO CAN PARTNER */}
      <RevealSection as="section" id="who-can-partner" className="partners-container partners-section">
        <div className="partners-section__head">
          <p className="partners-eyebrow">BUILT FOR RETAIL &amp; DESTINATIONS</p>
          <h2>Who Can Partner with Zorevi?</h2>
          <p>Whether you manage a landmark shopping mall, a flagship fashion label, or a multi-brand store, Zorevi brings high-intent shoppers to your floor.</p>
        </div>

        <div className="partners-three-grid">
          {WHO_CAN_PARTNER.map(({ id, icon: Icon, title, subtitle, image, imageAlt, bullets }) => {
            const isSelected = form.businessType === id;
            return (
              <article className={`partners-type-card ${isSelected ? 'is-selected' : ''}`} key={id}>
                <div className="partners-type-card__media">
                  <img src={image} alt={imageAlt} loading="lazy" decoding="async" />
                  <span className="partners-type-card__icon" aria-hidden="true"><Icon size={20} /></span>
                </div>
                <div className="partners-type-card__body">
                  <h3>{title}</h3>
                  <small className="partners-type-card__sub">{subtitle}</small>
                  <ul>
                    {bullets.map((b) => (
                      <li key={b}><CheckCircle2 size={15} aria-hidden="true" /> <span>{b}</span></li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="partners-type-card__cta"
                    onClick={() => selectPartnerCategory(id)}
                  >
                    Apply as {title.replace(/s$/, '')} <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </RevealSection>

      {/* 3. INTERACTIVE 5-STEP PARTNERSHIP JOURNEY */}
      <RevealSection as="section" className="partners-container partners-section">
        <div className="partners-journey-band">
          <div className="partners-section__head partners-section__head--center">
            <p className="partners-eyebrow">SIMPLE ONBOARDING JOURNEY</p>
            <h2>How Partnership Works</h2>
            <p>Go from partnership request to live store offers and stylist availability in five structured steps.</p>
          </div>

          <div className="partners-journey-steps" role="tablist" aria-label="Five partnership onboarding steps">
            <div
              className="partners-journey-track"
              aria-hidden="true"
              style={{ '--journey-progress': `${(activeJourneyIdx / (PARTNERSHIP_STEPS.length - 1)) * 100}%` }}
            />
            {PARTNERSHIP_STEPS.map((s, idx) => {
              const isActive = idx === activeJourneyIdx;
              const isDone = idx < activeJourneyIdx;
              return (
                <button
                  key={s.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`partners-journey-tab ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                  onClick={() => setActiveJourneyIdx(idx)}
                >
                  <span className="partners-journey-tab__num">{s.num}</span>
                  <strong>{s.title}</strong>
                  <small>{s.text}</small>
                </button>
              );
            })}
          </div>

          <div className="partners-journey-stage" role="tabpanel" aria-live="polite">
            <div className="partners-journey-stage__media">
              <img
                key={activeJourneyStep.image}
                src={activeJourneyStep.image}
                alt={activeJourneyStep.alt}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="partners-journey-stage__copy">
              <span className="partners-journey-stage__pill">STEP {activeJourneyStep.num} OF 05</span>
              <h3>{activeJourneyStep.title}</h3>
              <p>{activeJourneyStep.detail}</p>
              <div className="partners-journey-stage__highlight">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>{activeJourneyStep.highlight}</span>
              </div>
              <div className="partners-journey-stage__nav">
                <button
                  type="button"
                  className="partners-btn partners-btn--outline partners-btn--sm"
                  disabled={activeJourneyIdx === 0}
                  onClick={() => setActiveJourneyIdx((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={14} aria-hidden="true" /> Previous
                </button>
                {activeJourneyIdx < PARTNERSHIP_STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="partners-btn partners-btn--primary partners-btn--sm"
                    onClick={() => setActiveJourneyIdx((i) => Math.min(PARTNERSHIP_STEPS.length - 1, i + 1))}
                  >
                    Next Step <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <a href="#onboarding" className="partners-btn partners-btn--primary partners-btn--sm">
                    Start Application <ArrowRight size={14} aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* 4. PARTNERSHIP BENEFITS */}
      <RevealSection as="section" id="benefits" className="partners-container partners-section">
        <div className="partners-section__head">
          <p className="partners-eyebrow">WHY PARTNER WITH ZOREVI</p>
          <h2>Partnership Benefits</h2>
          <p>Turn high-intent discovery into footfall, higher conversion, and memorable personalized shopping.</p>
        </div>
        <div className="partners-benefits-grid">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <div className="partners-benefit-card" key={title}>
              <span className="partners-benefit-card__icon" aria-hidden="true"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </RevealSection>

      {/* 5. PROMOTIONAL EXAMPLES (CLEARLY LABELED AS ILLUSTRATIVE) */}
      <RevealSection as="section" className="partners-container partners-section">
        <div className="partners-section__head-row">
          <div className="partners-section__head">
            <p className="partners-eyebrow">CAMPAIGN FORMATS</p>
            <h2>Promotional Campaign Examples</h2>
            <p>Sample formats showing how malls and brands showcase stylist availability, offers, and exclusive coupons on Zorevi (illustrative formats only).</p>
          </div>
          <div className="partners-campaign-filters" role="group" aria-label="Filter campaign example formats">
            {CAMPAIGN_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`partners-filter-pill ${campaignFilter === cat.id ? 'is-active' : ''}`}
                aria-pressed={campaignFilter === cat.id}
                onClick={() => setCampaignFilter(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="partners-examples-grid">
          {filteredCampaigns.map((ex) => (
            <article className="partners-example-card" key={ex.tag}>
              <div className="partners-example-card__thumb">
                <img src={ex.image} alt={ex.alt} loading="lazy" decoding="async" />
                <div className="partners-example-card__badges">
                  <span className="is-illustrative">{ex.badge}</span>
                  <span className="is-tag">{ex.tag}</span>
                </div>
              </div>
              <div className="partners-example-card__body">
                <small>{ex.brand}</small>
                <h3>{ex.offer}</h3>
                <p>{ex.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </RevealSection>

      {/* 6. PARTNER ONBOARDING MULTI-STEP FORM + STATUS TRACKER */}
      <RevealSection as="section" id="onboarding" className="partners-container partners-section partners-onboarding-grid">
        <div className="partners-form-card">
          <div className="partners-form-card__head">
            <p className="partners-eyebrow">PARTNER APPLICATION</p>
            <h2>Apply to Become a Zorevi Partner</h2>
            <p>Submit your mall, brand, or retail store partnership details for review by our team.</p>
          </div>

          {submittedApp ? (
            <div className="partners-confirmation" role="status">
              <div className="partners-confirmation__icon"><BadgeCheck size={34} /></div>
              <h3>Partnership Request Received</h3>
              <p>
                Thank you, <strong>{submittedApp.contactPerson}</strong>. Your application for{' '}
                <strong>{submittedApp.businessName}</strong> has been submitted for review.
              </p>
              <div className="partners-confirmation__ref">
                <span>Application Reference Number</span>
                <strong>{submittedApp.applicationId}</strong>
                <small>Status: Pending Review</small>
              </div>
              <div className="partners-confirmation__actions">
                <button
                  type="button"
                  className="partners-btn partners-btn--outline"
                  onClick={() => {
                    setSubmittedApp(null);
                    setFormStep(1);
                    setSupportingFiles([]);
                  }}
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="partners-form">
              <div className="partners-form-stepper" aria-label="Application progress">
                {[
                  { step: 1, label: 'Business & Contact' },
                  { step: 2, label: 'Location & Presence' },
                  { step: 3, label: 'Offers & Documents' },
                ].map((item) => (
                  <button
                    key={item.step}
                    type="button"
                    className={`partners-stepper-item ${formStep === item.step ? 'is-active' : ''} ${formStep > item.step ? 'is-done' : ''}`}
                    onClick={() => { if (item.step < formStep) setFormStep(item.step); }}
                  >
                    <span>0{item.step}</span>
                    <strong>{item.label}</strong>
                  </button>
                ))}
              </div>

              {formStep === 1 && (
                <div className="partners-form-fields">
                  <div className="partners-field">
                    <label htmlFor="partner-type">Business Type *</label>
                    <select
                      id="partner-type"
                      value={form.businessType}
                      onChange={(e) => updateField('businessType', e.target.value)}
                    >
                      <option value="SHOPPING_MALL">Shopping Mall</option>
                      <option value="FASHION_BRAND">Fashion Brand</option>
                      <option value="RETAIL_STORE">Retail Store</option>
                    </select>
                  </div>

                  <div className="partners-field">
                    <label htmlFor="partner-name">Brand / Store / Mall Name *</label>
                    <input
                      id="partner-name"
                      type="text"
                      required
                      placeholder="e.g., Inorbit Mall or Aura Couture Store"
                      value={form.businessName}
                      onChange={(e) => updateField('businessName', e.target.value)}
                    />
                  </div>

                  <div className="partners-field-row">
                    <div className="partners-field">
                      <label htmlFor="partner-contact">Contact Person *</label>
                      <input
                        id="partner-contact"
                        type="text"
                        required
                        placeholder="Full name"
                        value={form.contactPerson}
                        onChange={(e) => updateField('contactPerson', e.target.value)}
                      />
                    </div>
                    <div className="partners-field">
                      <label htmlFor="partner-phone">Mobile Number *</label>
                      <input
                        id="partner-phone"
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={form.mobileNumber}
                        onChange={(e) => updateField('mobileNumber', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="partners-field">
                    <label htmlFor="partner-email">Business Email *</label>
                    <input
                      id="partner-email"
                      type="email"
                      required
                      placeholder="partnerships@yourbrand.com"
                      value={form.businessEmail}
                      onChange={(e) => updateField('businessEmail', e.target.value)}
                    />
                  </div>

                  <div className="partners-form-nav">
                    <button type="button" className="partners-btn partners-btn--primary" onClick={handleNextStep}>
                      Continue to Location <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {formStep === 2 && (
                <div className="partners-form-fields">
                  <div className="partners-field-row">
                    <div className="partners-field">
                      <label htmlFor="partner-city">City / Location *</label>
                      <input
                        id="partner-city"
                        type="text"
                        required
                        placeholder="Hyderabad"
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                      />
                    </div>
                    <div className="partners-field">
                      <label htmlFor="partner-website">Website</label>
                      <input
                        id="partner-website"
                        type="url"
                        placeholder="https://yourstore.com"
                        value={form.websiteUrl}
                        onChange={(e) => updateField('websiteUrl', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="partners-field">
                    <label htmlFor="partner-address">Business Address *</label>
                    <textarea
                      id="partner-address"
                      rows={3}
                      required
                      placeholder="Full mall, street, locality, and PIN code"
                      value={form.businessAddress}
                      onChange={(e) => updateField('businessAddress', e.target.value)}
                    />
                  </div>

                  <div className="partners-field">
                    <label htmlFor="partner-social">Instagram / Social Media Handle</label>
                    <input
                      id="partner-social"
                      type="text"
                      placeholder="@yourbrand"
                      value={form.socialHandle}
                      onChange={(e) => updateField('socialHandle', e.target.value)}
                    />
                  </div>

                  <div className="partners-form-nav">
                    <button type="button" className="partners-btn partners-btn--outline" onClick={() => setFormStep(1)}>
                      Back
                    </button>
                    <button type="button" className="partners-btn partners-btn--primary" onClick={handleNextStep}>
                      Continue to Requirements <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {formStep === 3 && (
                <div className="partners-form-fields">
                  <div className="partners-field">
                    <label htmlFor="partner-reqs">Partnership Requirements *</label>
                    <textarea
                      id="partner-reqs"
                      rows={3}
                      required
                      placeholder="Tell us about your store count, stylist lounge space, or campaign objectives..."
                      value={form.requirements}
                      onChange={(e) => updateField('requirements', e.target.value)}
                    />
                  </div>

                  <div className="partners-field-row">
                    <div className="partners-field">
                      <label htmlFor="partner-offer">Proposed Offer Summary</label>
                      <input
                        id="partner-offer"
                        type="text"
                        placeholder="e.g., Flat 10% OFF with Stylist Session"
                        value={form.proposedOfferSummary}
                        onChange={(e) => updateField('proposedOfferSummary', e.target.value)}
                      />
                    </div>
                    <div className="partners-field">
                      <label htmlFor="partner-timings">Stylist Availability Timings</label>
                      <input
                        id="partner-timings"
                        type="text"
                        placeholder="e.g., 11:00 AM – 6:00 PM"
                        value={form.stylistTimings}
                        onChange={(e) => updateField('stylistTimings', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="partners-field">
                    <label htmlFor="partner-docs">Supporting Documents (Optional: PDF, JPG, PNG)</label>
                    <label className="partners-upload-box" htmlFor="partner-docs">
                      <Upload size={18} aria-hidden="true" />
                      <span>
                        {supportingFiles.length > 0
                          ? `${supportingFiles.length} file(s) attached — click to add more`
                          : 'Attach store brochure, registration proof, or campaign deck (optional)'}
                      </span>
                      <input
                        id="partner-docs"
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        style={{ display: 'none' }}
                        onChange={(e) => setSupportingFiles(Array.from(e.target.files || []))}
                      />
                    </label>
                    {supportingFiles.length > 0 && (
                      <div className="partners-file-chips">
                        {supportingFiles.map((file, idx) => (
                          <span className="partners-file-chip" key={`${file.name}-${idx}`}>
                            <span>{file.name}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => removeSupportingFile(idx)}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="partners-form-nav">
                    <button type="button" className="partners-btn partners-btn--outline" onClick={() => setFormStep(2)}>
                      Back
                    </button>
                    <button type="submit" className="partners-btn partners-btn--primary" disabled={submitting}>
                      {submitting ? 'Submitting Request…' : 'Submit Partnership Application'} <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>

        {/* TRACK APPLICATION STATUS SIDEBAR */}
        <aside className="partners-tracker-card">
          <div className="partners-tracker-card__head">
            <span className="partners-tracker-card__icon" aria-hidden="true">
              <ClipboardCheck size={20} />
            </span>
            <div>
              <h3>Track Application Status</h3>
              <p>Check the live status of your submitted partnership request.</p>
            </div>
          </div>

          <form onSubmit={handleTrackStatus} className="partners-tracker-form">
            <label htmlFor="track-partner-ref" className="sr-only">Application reference ID</label>
            <input
              id="track-partner-ref"
              type="text"
              placeholder="Enter Reference ID (e.g., PRT-2026-...)"
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value)}
            />
            <button type="submit" className="partners-btn partners-btn--primary partners-btn--full" disabled={trackingLoading}>
              {trackingLoading ? 'Checking…' : 'Check Status'}
            </button>
          </form>

          {trackError && <p className="partners-tracker-error" role="alert">{trackError}</p>}

          {trackedStatus && (
            <div className="partners-tracker-result">
              <div className="partners-tracker-result__row">
                <strong>{trackedStatus.businessName}</strong>
                <span className={`partners-status-pill is-${STATUS_LABELS[trackedStatus.status]?.tone || 'pending'}`}>
                  {STATUS_LABELS[trackedStatus.status]?.label || trackedStatus.status}
                </span>
              </div>
              <small>{trackedStatus.applicationId} &middot; {trackedStatus.city}</small>
              <p className="partners-tracker-result__meta">
                Submitted: {new Date(trackedStatus.submittedAt).toLocaleDateString('en-IN')}
              </p>
              {trackedStatus.reviewNote && (
                <div className="partners-tracker-note">
                  <strong>Review Note:</strong> {trackedStatus.reviewNote}
                </div>
              )}
            </div>
          )}

          <div className="partners-tracker-info">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>
              Looking to join Zorevi as an independent <strong>Personal Fashion Stylist</strong> instead?{' '}
              <Link to="/for-personal-stylists">Go to For Personal Stylists</Link>.
            </p>
          </div>
        </aside>
      </RevealSection>

      {/* 7. FAQ */}
      <RevealSection as="section" className="partners-container partners-section">
        <div className="partners-section__head">
          <p className="partners-eyebrow">PARTNER FAQ</p>
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="partners-faq-list">
          {PARTNER_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <article className={`partners-faq-item ${isOpen ? 'is-open' : ''}`} key={faq.q}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                </h3>
                {isOpen && <p>{faq.a}</p>}
              </article>
            );
          })}
        </div>
      </RevealSection>

      {/* 8. FINAL CTA */}
      <div className="partners-container">
        <section className="partners-final-cta">
          <div>
            <p className="partners-eyebrow partners-eyebrow--light">READY TO PARTNER?</p>
            <h2>Let&rsquo;s Make Shopping More Personal.</h2>
            <p>Join Zorevi to connect your mall, brand, or retail store with shoppers and verified personal stylists.</p>
          </div>
          <a href="#onboarding" className="partners-btn partners-btn--white">
            Become a Partner <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>
      </div>
    </main>
  );
}
