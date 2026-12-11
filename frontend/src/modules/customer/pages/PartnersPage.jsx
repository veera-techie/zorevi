import { useState } from 'react';
import {
  ArrowDown, ArrowRight, BadgeCheck, BarChart3, Building2, CheckCircle2,
  ChevronDown, ClipboardCheck, FileText, Globe, Megaphone, Search,
  ShieldCheck, ShoppingBag, Sparkles, Store, Tag, Ticket, Upload, Users,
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
    bullets: [
      'Increase neighborhood and mall store visibility',
      'Attract new style-conscious shoppers',
      'Offer personalized 1-on-1 wardrobe consultations',
      'Promote in-store discounts and styling events',
    ],
  },
];

const PARTNERSHIP_STEPS = [
  { num: '01', title: 'Submit Partnership Request', text: 'Share your mall, brand, or retail store profile, city, and styling goals.' },
  { num: '02', title: 'Zorevi Reviews Your Application', text: 'Our partner team verifies business details and store locations.' },
  { num: '03', title: 'Complete Verification & Onboarding', text: 'Confirm meeting points, timings, and partner program setup.' },
  { num: '04', title: 'Add Stores, Offers & Stylist Availability', text: 'Configure active coupons, store directories, and stylist hours.' },
  { num: '05', title: 'Go Live on Zorevi', text: 'Appear across Zorevi discovery, destinations, and offer carousels.' },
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

const EXAMPLE_CAMPAIGNS = [
  { badge: 'Illustrative Example', tag: 'Stylist Available Today', brand: 'Inorbit Flagship', offer: 'Personal Stylist On-Site · 11 AM – 5 PM', detail: 'Walk-in and pre-booked styling lounge for festive and corporate looks.' },
  { badge: 'Illustrative Example', tag: 'Free Styling Consultation', brand: 'Weekend Wardrobe Edit', offer: 'Complimentary 45-Min Style Session', detail: 'Offered with minimum store purchase during weekend brand showcases.' },
  { badge: 'Illustrative Example', tag: 'Discount with Stylist Booking', brand: 'Seasonal Collection', offer: 'Flat 10% OFF with Zorevi Booking', detail: 'Exclusive privilege unlocked when customers book a personal stylist.' },
  { badge: 'Illustrative Example', tag: 'Festival Shopping Offer', brand: 'Diwali & Wedding Edit', offer: '₹1,000 Privilege on Ethnic Wear', detail: 'Curated bridal, groom, and family shopping packages across partner stores.' },
  { badge: 'Illustrative Example', tag: 'New Collection Promo', brand: 'Autumn / Winter Drop', offer: 'Early Access + Styling Preview', detail: 'Invite Zorevi shoppers to preview newly arrived seasonal lines.' },
  { badge: 'Illustrative Example', tag: 'Exclusive Mall Coupon', brand: 'Central Atrium Pass', offer: 'Multi-Store Coupon Bundle', detail: 'Single redeemable code valid across participating fashion outlets.' },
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
  const [formStep, setFormStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [supportingFiles, setSupportingFiles] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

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

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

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

  return (
    <main className="partners-page">
      {/* 1. PARTNER HERO */}
      <section className="partners-hero" aria-labelledby="partners-hero-title">
        <div className="partners-hero__copy">
          <span className="partners-eyebrow">
            <Building2 size={14} /> ZOREVI RETAIL &amp; MALL PARTNERSHIPS
          </span>
          <h1 id="partners-hero-title">
            Grow Your Store. Attract More Shoppers. <span>Partner with Zorevi.</span>
          </h1>
          <p>
            Connect your shopping destination, fashion brand or retail store with customers looking for personalized shopping experiences.
          </p>
          <div className="partners-hero__actions">
            <a href="#benefits" className="zorevi-btn zorevi-btn--outline">
              Explore Partnership Benefits <ArrowDown size={16} />
            </a>
            <a href="#onboarding" className="zorevi-btn zorevi-btn--primary">
              Become a Partner <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <div className="partners-hero__visual">
          <img
            src="/assets/images/partner-hero-mall.jpg"
            alt="Luxury modern Indian shopping mall atrium with fashion stores, shoppers, and a personal stylist"
          />
        </div>
      </section>

      {/* 2. WHO CAN PARTNER */}
      <RevealSection as="section" id="who-can-partner" className="partners-section">
        <div className="partners-section__head">
          <p className="discovery-eyebrow">BUILT FOR RETAIL &amp; DESTINATIONS</p>
          <h2>Who Can Partner with Zorevi?</h2>
          <p>Whether you manage a landmark shopping mall, a flagship fashion label, or a multi-brand store, Zorevi brings high-intent shoppers to your floor.</p>
        </div>
        <div className="partners-three-grid">
          {WHO_CAN_PARTNER.map(({ id, icon: Icon, title, bullets }) => (
            <article className="partners-type-card" key={id}>
              <span className="partners-type-card__icon"><Icon size={22} /></span>
              <h3>{title}</h3>
              <ul>
                {bullets.map((b) => (
                  <li key={b}><CheckCircle2 size={15} /> {b}</li>
                ))}
              </ul>
              <a
                href="#onboarding"
                className="partners-type-card__cta"
                onClick={() => updateField('businessType', id)}
              >
                Apply as {title.replace(/s$/, '')} <ArrowRight size={14} />
              </a>
            </article>
          ))}
        </div>
      </RevealSection>

      {/* 3. HOW PARTNERSHIP WORKS */}
      <RevealSection as="section" className="partners-section partners-journey-band">
        <div className="partners-section__head">
          <p className="discovery-eyebrow">SIMPLE ONBOARDING JOURNEY</p>
          <h2>How Partnership Works</h2>
          <p>Go from partnership request to live store offers and stylist availability in five structured steps.</p>
        </div>
        <ol className="partners-five-grid">
          {PARTNERSHIP_STEPS.map((s) => (
            <li className="partners-step-card" key={s.num}>
              <span className="partners-step-card__num">{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </RevealSection>

      {/* 4. PARTNERSHIP BENEFITS */}
      <RevealSection as="section" id="benefits" className="partners-section">
        <div className="partners-section__head">
          <p className="discovery-eyebrow">WHY PARTNER WITH ZOREVI</p>
          <h2>Partnership Benefits</h2>
          <p>Turn high-intent discovery into footfall, higher conversion, and memorable personalized shopping.</p>
        </div>
        <div className="partners-benefits-grid">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <div className="partners-benefit-card" key={title}>
              <span className="partners-benefit-card__icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </RevealSection>

      {/* 5. PROMOTIONAL EXAMPLES (CLEARLY LABELED AS ILLUSTRATIVE) */}
      <RevealSection as="section" className="partners-section">
        <div className="partners-section__head">
          <p className="discovery-eyebrow">CAMPAIGN FORMATS</p>
          <h2>Promotional Campaign Examples</h2>
          <p>Examples of how malls and brands showcase stylist availability, offers, and exclusive coupons on Zorevi (illustrative formats only).</p>
        </div>
        <div className="partners-examples-grid">
          {EXAMPLE_CAMPAIGNS.map((ex) => (
            <article className="partners-example-card" key={ex.tag}>
              <div className="partners-example-card__badges">
                <span className="is-illustrative">{ex.badge}</span>
                <span className="is-tag">{ex.tag}</span>
              </div>
              <small>{ex.brand}</small>
              <h3>{ex.offer}</h3>
              <p>{ex.detail}</p>
            </article>
          ))}
        </div>
      </RevealSection>

      {/* 6. PARTNER ONBOARDING MULTI-STEP FORM + STATUS TRACKER */}
      <RevealSection as="section" id="onboarding" className="partners-section partners-onboarding-grid">
        <div className="partners-form-card">
          <div className="partners-form-card__head">
            <p className="discovery-eyebrow">PARTNER APPLICATION</p>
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
                  className="zorevi-btn zorevi-btn--outline"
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
                    <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={handleNextStep}>
                      Continue to Location <ArrowRight size={15} />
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
                    <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setFormStep(1)}>
                      Back
                    </button>
                    <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={handleNextStep}>
                      Continue to Requirements <ArrowRight size={15} />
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
                      <Upload size={18} />
                      <span>
                        {supportingFiles.length > 0
                          ? `${supportingFiles.length} file(s) selected: ${supportingFiles.map((f) => f.name).join(', ')}`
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
                  </div>

                  <div className="partners-form-nav">
                    <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setFormStep(2)}>
                      Back
                    </button>
                    <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={submitting}>
                      {submitting ? 'Submitting Request…' : 'Submit Partnership Application'} <ArrowRight size={15} />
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
            <ClipboardCheck size={20} color="#7C3AED" />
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
            <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={trackingLoading}>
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
            <ShieldCheck size={17} color="#7C3AED" />
            <p>
              Looking to join Zorevi as an independent <strong>Personal Fashion Stylist</strong> instead?{' '}
              <a href="/for-personal-stylists">Go to For Personal Stylists</a>.
            </p>
          </div>
        </aside>
      </RevealSection>

      {/* 7. FAQ */}
      <RevealSection as="section" className="partners-section">
        <div className="partners-section__head">
          <p className="discovery-eyebrow">PARTNER FAQ</p>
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
                    <ChevronDown size={18} />
                  </button>
                </h3>
                {isOpen && <p>{faq.a}</p>}
              </article>
            );
          })}
        </div>
      </RevealSection>

      {/* 8. FINAL CTA */}
      <section className="partners-final-cta">
        <div>
          <p className="discovery-eyebrow">READY TO PARTNER?</p>
          <h2>Let&rsquo;s Make Shopping More Personal.</h2>
          <p>Join Zorevi to connect your mall, brand, or retail store with shoppers and verified personal stylists.</p>
        </div>
        <a href="#onboarding" className="zorevi-btn zorevi-btn--primary">
          Become a Partner <ArrowRight size={16} />
        </a>
      </section>
    </main>
  );
}
