import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Building2, CalendarCheck2, CheckCircle2, ChevronDown,
  HelpCircle, Mail, Search, Send, ShieldCheck, Sparkles, Tag, X,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import usePageMeta from '../../../hooks/usePageMeta';
import { RevealSection } from '../../../components/common/MotionPrimitives';
import './HelpPage.css';

const HELP_CATEGORIES = [
  {
    id: 'all',
    label: 'All Topics',
  },
  {
    id: 'bookings',
    label: 'Bookings & Pricing',
    icon: CalendarCheck2,
    description: 'Session rates, 30% booking advance & rescheduling',
    linkLabel: 'Open My Bookings',
    linkTo: '/bookings',
  },
  {
    id: 'destinations',
    label: 'Fashion Hubs & Malls',
    icon: Building2,
    description: 'Mall meeting points, partner stores & video sessions',
    linkLabel: 'Explore Fashion Hubs',
    linkTo: '/explore/fashion-hubs',
  },
  {
    id: 'offers',
    label: 'Offers & Coupons',
    icon: Tag,
    description: 'Claiming brand privileges with stylist bookings',
    linkLabel: 'Browse Active Offers',
    linkTo: '/offers',
  },
  {
    id: 'onboarding',
    label: 'Stylists & Partners',
    icon: ShieldCheck,
    description: 'Joining as a Personal Stylist or Mall/Brand Partner',
    linkLabel: 'Track Stylist Status',
    linkTo: '/personal-stylist/application-status',
  },
];

const FAQS = [
  {
    category: 'bookings',
    q: 'How do personal stylist sessions and pricing work?',
    a: 'Verified personal stylists list their session fee and duration (typically starting from ₹499 / 2 hours). After your stylist confirms your request, you pay a 30% advance to lock the booking and settle the remaining 70% after the session.',
  },
  {
    category: 'destinations',
    q: 'Where do I meet my personal stylist?',
    a: 'You can meet your stylist at featured shopping destinations and malls (such as Inorbit Mall, The Forum Sujana Mall, or GVK One Mall), partner brand stores, or book a video styling consultation.',
  },
  {
    category: 'offers',
    q: 'How do I use partner offers and coupon codes?',
    a: 'Browse active offers on the Landing Page or Offers page, click View Offer to copy the coupon code, and book a personal stylist session at the participating shopping destination or brand.',
  },
  {
    category: 'onboarding',
    q: 'How do I apply as a Personal Stylist vs. Become a Partner?',
    a: 'Independent fashion stylists should use the "For Personal Stylists" link in the header (/for-personal-stylists). Shopping malls, fashion brands, and retail stores should use "Become a Partner" (/partners).',
  },
  {
    category: 'onboarding',
    q: 'How can I track my partner or stylist application?',
    a: 'Stylists can check status at /personal-stylist/application-status, and retail/mall partners can check live status using their Reference ID on the /partners page.',
  },
  {
    category: 'bookings',
    q: 'Can I chat with my stylist before the shopping walk?',
    a: 'Yes. Once your booking request is confirmed, direct in-app chat unlocks inside your Customer Bookings page so you can align on occasion details, sizes, and exact mall meeting points.',
  },
];

export default function HelpPage() {
  usePageMeta({
    title: 'Help Center & Support — Zorevi',
    description:
      'Get answers about personal stylist bookings, shopping destinations, coupons, partner onboarding, and Zorevi accounts.',
  });

  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqKey, setOpenFaqKey] = useState(FAQS[0].q);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Booking & Scheduling');
  const [message, setMessage] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');
  const { addToast } = useApp();

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQS.filter((item) => {
      const catMatch = activeCategory === 'all' || item.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [activeCategory, searchQuery]);

  const handleCategorySelect = (categoryId) => {
    setActiveCategory(categoryId);
    const firstMatch = FAQS.find(
      (item) => categoryId === 'all' || item.category === categoryId,
    );
    if (firstMatch) setOpenFaqKey(firstMatch.q);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedNotice('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      addToast('Please fill out all required fields.', 'error');
      return;
    }
    addToast(
      'Thank you! Signed-in customers can also track live support tickets under Account > Support.',
      'success',
    );
    setSubmittedNotice(
      `Thanks ${name.trim()} — your "${topic}" inquiry has been noted. Signed-in customers can also track live tickets under Customer Support.`,
    );
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <main className="help-page">
      {/* ============================================================
          1. FLOWING HELP HERO & LIVE SEARCH
         ============================================================ */}
      <section className="help-hero" aria-labelledby="help-page-title">
        <div className="help-container help-hero__inner">
          <p className="help-hero__eyebrow">
            <Sparkles size={14} aria-hidden="true" /> ZOREVI HELP &amp; SUPPORT CENTER
          </p>
          <h1 id="help-page-title">
            How Can We <span>Help You Today?</span>
          </h1>
          <p className="help-hero__lead">
            Find answers about personal stylist bookings, shopping destinations, exclusive offers, and onboarding.
          </p>

          <div className="help-search" role="search">
            <Search size={18} className="help-search__icon" aria-hidden="true" />
            <label htmlFor="help-faq-search" className="sr-only">
              Search help topics
            </label>
            <input
              id="help-faq-search"
              type="search"
              placeholder="Search topics (e.g., 30% advance, Inorbit, coupon, tracking)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="help-search__clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          2. QUICK TOPIC EXPLORER CARDS
         ============================================================ */}
      <RevealSection as="section" className="help-topics-section" aria-label="Help topics">
        <div className="help-container">
          <div className="help-topics__grid">
            {HELP_CATEGORIES.filter((cat) => cat.id !== 'all').map(
              ({ id, label, icon: Icon, description, linkLabel, linkTo }) => {
                const isSelected = activeCategory === id;
                return (
                  <article
                    key={id}
                    className={`help-topic-card ${isSelected ? 'is-active' : ''}`}
                  >
                    <button
                      type="button"
                      className="help-topic-card__main"
                      onClick={() => handleCategorySelect(isSelected ? 'all' : id)}
                      aria-pressed={isSelected}
                    >
                      <span className="help-topic-card__icon" aria-hidden="true">
                        <Icon size={20} />
                      </span>
                      <h2>{label}</h2>
                      <p>{description}</p>
                    </button>
                    <Link to={linkTo} className="help-topic-card__link">
                      <span>{linkLabel}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </article>
                );
              },
            )}
          </div>
        </div>
      </RevealSection>

      {/* ============================================================
          3. FAQ ACCORDION & SUPPORT INQUIRY FORM
         ============================================================ */}
      <RevealSection as="section" className="help-main-section" aria-labelledby="help-faq-heading">
        <div className="help-container help-main__grid">
          {/* Left: Filterable FAQs */}
          <div className="help-faq-column">
            <div className="help-faq-column__head">
              <div>
                <p className="discovery-eyebrow">ANSWERS &amp; GUIDES</p>
                <h2 id="help-faq-heading">Frequently Asked Questions</h2>
              </div>
            </div>

            <div className="help-filter-pills" role="tablist" aria-label="Filter FAQ category">
              {HELP_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.id}
                  className={`help-filter-pill ${activeCategory === cat.id ? 'is-active' : ''}`}
                  onClick={() => handleCategorySelect(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredFaqs.length > 0 ? (
              <div className="help-faq-list">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openFaqKey === faq.q;
                  const panelId = `help-faq-panel-${idx}`;
                  return (
                    <article
                      key={faq.q}
                      className={`help-faq-item ${isOpen ? 'is-open' : ''}`}
                    >
                      <h3>
                        <button
                          type="button"
                          onClick={() => setOpenFaqKey(isOpen ? '' : faq.q)}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                        >
                          <span>{faq.q}</span>
                          <ChevronDown size={18} aria-hidden="true" />
                        </button>
                      </h3>
                      <div id={panelId} className="help-faq-item__body" hidden={!isOpen}>
                        <p>{faq.a}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="help-empty">
                <HelpCircle size={26} aria-hidden="true" />
                <h3>No matching questions found</h3>
                <p>Try clearing your filter or send us your question directly using the form.</p>
                <button
                  type="button"
                  className="help-reset-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                >
                  Show All FAQs
                </button>
              </div>
            )}
          </div>

          {/* Right: Support Inquiry Form */}
          <div className="help-form-column">
            <div className="help-form-card">
              <div className="help-form-card__head">
                <span className="help-form-card__badge">
                  <Mail size={13} aria-hidden="true" /> DIRECT INQUIRY
                </span>
                <h2>Send a Support Inquiry</h2>
                <p>
                  Need account-specific booking help?{' '}
                  <Link to="/customer/support">Open Customer Support</Link>.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div className="help-field">
                  <label htmlFor="support-name">Your Name *</label>
                  <input
                    id="support-name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="help-field">
                  <label htmlFor="support-email">Email Address *</label>
                  <input
                    id="support-email"
                    type="email"
                    inputMode="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="help-field">
                  <label htmlFor="support-topic">Topic</label>
                  <select
                    id="support-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option>Booking &amp; Scheduling</option>
                    <option>Shopping Destination &amp; Offers</option>
                    <option>Payment &amp; Refund</option>
                    <option>Personal Stylist Onboarding</option>
                    <option>Mall &amp; Brand Partnership</option>
                  </select>
                </div>

                <div className="help-field">
                  <label htmlFor="support-message">Message *</label>
                  <textarea
                    id="support-message"
                    rows="4"
                    placeholder="Describe your question..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>

                {submittedNotice && (
                  <p className="help-form-success" role="status">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{submittedNotice}</span>
                  </p>
                )}

                <button type="submit" className="help-submit-btn">
                  <span>Submit Support Inquiry</span>
                  <Send size={16} aria-hidden="true" />
                </button>
              </form>

              <div className="help-form-card__footer">
                <Link to="/contact">Direct Contact Channels</Link>
                <span aria-hidden="true">·</span>
                <Link to="/terms">Terms &amp; Conditions</Link>
                <span aria-hidden="true">·</span>
                <Link to="/privacy">Privacy Policy</Link>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>
    </main>
  );
}
