import { Link } from 'react-router-dom';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

const content = {
  terms: {
    title: 'Terms & Conditions',
    intro: 'These terms govern your access to and use of Zorevi’s personal fashion stylist marketplace, shopping destination directory, and partner promotions.',
    sections: [
      ['Marketplace Scope', 'Zorevi connects shoppers with verified personal fashion stylists and participating shopping destinations, malls, and retail brands.'],
      ['Booking Fees vs. Shopping Budgets', 'Customers submit styling session requests with preferred dates, slots, and venues. Confirmed appointments require a 30% advance payment of the stylist service fee, with the remaining 70% payable after session completion. Customer shopping budgets paid to retail stores remain separate and are never charged as platform styling income.'],
      ['Demo Checkout Environment', 'DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED. Payment and payout modules currently operate in simulated demo mode for verification and workflow testing.'],
      ['Cancellations, Refunds & Policies', 'All paid advance bookings include a 10-minute penalty-free cancellation grace period after successful advance payment verification, including appointments scheduled within 24 hours. Review our dedicated Cancellation Policy and Refund Policy for full details.'],
      ['Partner Offers & Coupons', 'Promotional discounts, free styling consultations, and coupon codes published by participating malls and brands are valid only during their listed validity windows and subject to store terms.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'Zorevi respects your privacy and handles personal account, booking, location, and application records responsibly.',
    sections: [
      ['Information We Collect', 'We collect account details, booking preferences, optional device location (used solely to display nearby stylists and shopping destinations), chat messages, and onboarding application details submitted by stylists or partners.'],
      ['How Information Is Used', 'Your information powers session scheduling, stylist matching, booking receipts, real-time session messaging, wishlist persistence, and partnership verification.'],
      ['Security & Access Controls', 'Session cookies are HTTP-only, state-changing API requests are protected with CSRF tokens, sensitive administrative actions are logged in audit trails, and role-based access controls isolate customer, stylist, and admin workflows.'],
      ['Your Choices', 'You can update profile details, manage wishlist items, or contact support@zorevi.in for privacy inquiries at any time.'],
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    intro: 'Learn how Zorevi uses essential cookies and local storage to keep your experience fast, personalized, and secure.',
    sections: [
      ['Essential Session & Security Cookies', 'We use strictly necessary HTTP-only session cookies and CSRF protection cookies so you stay securely signed in while browsing, booking, and managing your account.'],
      ['Preference Storage', 'Your selected city or locality and cookie consent choice are stored locally so nearby stylists and shopping destinations remain tailored across page visits.'],
      ['Managing Cookies', 'You can clear or restrict cookies in your browser settings at any time; essential cookies are required for login and booking checkout.'],
    ],
  },
  cancellation: {
    title: 'Cancellation Policy',
    intro: 'Understand how booking cancellations, the mandatory 10-minute grace period, stylist cancellations, no-shows, and Admin exception reviews work on Zorevi.',
    sections: [
      ['10-Minute Grace Period (All Bookings, Including Within 24 Hours)', 'Every customer booking that successfully completes its 30% advance payment verification immediately activates a 10-minute penalty-free cancellation grace window calculated from the server-recorded advance payment timestamp. This 10-minute grace period applies equally to appointments more than 24 hours away AND short-notice appointments scheduled within the next 24 hours. Pending, failed, or abandoned payments do not start this timer.'],
      ['Full Advance Refund During Grace Period', 'If you cancel within the 10-minute grace period (verified strictly by server timestamp), your booking is released and 100% of the verified 30% advance payment is recorded for full refund in demo mode.'],
      ['Standard Cancellations After the Grace Period', 'Normal customer cancellations are open up to 24 hours before the appointment. Once the 10-minute grace window expires, refund eligibility follows Zorevi’s Admin-configured tiered refund policy bands. Where tiered bands are not yet finalized or when cancelling within 24 hours or due to an emergency, requests are routed for Admin policy review rather than applying unapproved percentages.'],
      ['Stylist Cancellation & Reassignment Consent', 'If a personal stylist cancels or fails to attend a confirmed session, the customer chooses either a 100% full advance refund (demo mode) or free reassignment to an available verified stylist. Zorevi never automatically transfers a customer booking without explicit customer consent.'],
      ['No-Show Verification & 30-Minute Grace Window', 'When reporting a customer no-show, the personal stylist must check in at the meeting venue first. The customer is notified and given an approved 30-minute grace period. Advance allocation occurs only after explicit Admin verification—never automatically merely upon expiry of 30 minutes—and the 5% Zorevi commission is not automatically deducted from no-show compensation without business approval.'],
      ['Rescheduling & Admin Exceptions', 'Approved rescheduling updates the session slot while keeping the original advance payment history and does not reset the 10-minute cancellation grace period. Emergency cancellations and disputes remain reviewable by authorized Admins with full audit logs.'],
    ],
  },
  refund: {
    title: 'Refund Policy',
    intro: 'Transparent demo refund tracking, ledger integrity, and settlement timelines across customer, stylist, and Admin workflows.',
    sections: [
      ['Demo Mode Disclosure', 'DEMO PAYMENT – NO REAL MONEY IS TRANSFERRED. All refunds recorded on Zorevi operate as simulated ledger transactions with linked transaction references.'],
      ['Immutable Transaction Ledger', 'Original payment attempt records are never overwritten. Every refund is created as a separate linked refund transaction referencing the verified payment attempt, cancellation reason, percentage applied, and timestamp.'],
      ['Grace Period & Stylist Cancellation Refunds', 'Eligible 10-minute grace-period cancellations and stylist cancellations/no-shows (when customer elects a refund) qualify for 100% of the verified advance amount paid, credited either to the customer’s Demo ZorWallet or simulated original payment method.'],
      ['Configurable Tiered Policy Refunds', 'Post-grace standard cancellation refunds strictly follow tiered percentage bands configured through the Admin Operations dashboard. Pending or failed refund entries preserve their status and support idempotent Admin retry without creating duplicate refunds.'],
    ],
  },
  'stylist-terms': {
    title: 'Personal Stylist Terms',
    intro: 'Guidelines governing verified personal fashion stylists, availability integrity, commission structure, and simulated payouts on Zorevi.',
    sections: [
      ['Verification & Professional Conduct', 'Personal stylists must maintain accurate credentials, specialty tags, service fees, and venue availability. Stylists meet shoppers only at approved malls, boutiques, or designated studio spaces.'],
      ['Commission & Earnings Availability', 'Zorevi charges a standard 5% commission (configurable through Admin) on eligible stylist service fees. Client shopping budgets paid at retail stores are excluded. Earnings become eligible for simulated payout only after session completion, collection of the remaining 70% balance, and clearance of any active dispute or no-show review.'],
      ['Schedule Integrity & No-Show Duties', 'Stylists are expected to honor confirmed sessions and check in at the venue before reporting any customer no-show. Unjustified stylist cancellations trigger full customer refund or consent-based reassignment options.'],
      ['Simulated Payouts', 'All earnings disbursements are currently simulated internally for testing and verification; no live bank transfers occur in demo mode.'],
    ],
  },
  'partner-terms': {
    title: 'Partner Mall & Brand Terms',
    intro: 'Program terms for shopping malls, fashion brands, and retail stores participating on Zorevi.',
    sections: [
      ['Partner Eligibility & Verification', 'Shopping malls, fashion brands, and retail stores submit onboarding requests that receive a unique tracking ID (PRT-...) and undergo Zorevi verification prior to going live.'],
      ['Promotions & Stylist Availability', 'Partners must display truthful offer headlines, validity dates, coupon terms, and on-site stylist timings. Expired or inactive promotions are automatically excluded from live customer carousels.'],
      ['Separate from Personal Stylist Onboarding', 'Retail partner onboarding promotes physical destinations, store collections, and offers. Independent styling professionals apply separately via the For Personal Stylists portal.'],
    ],
  },
};

export default function LegalPage({ document: documentType }) {
  const page = content[documentType] || content.terms;

  usePageMeta({
    title: page.title,
    description: page.intro,
  });

  return (
    <main className="discovery-page public-legal-page">
      <header className="public-info-hero">
        <p className="discovery-eyebrow">ZOREVI POLICIES</p>
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
      </header>
      <div className="public-legal-sections" style={{ marginTop: '24px' }}>
        {page.sections.map(([title, text]) => (
          <section className="public-detail-panel" key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
      <div className="public-detail-panel" style={{ marginTop: '20px' }}>
        <h3>All Zorevi Policies</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '10px' }}>
          <Link to="/cancellation-policy" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Cancellation Policy</Link>
          <Link to="/refund-policy" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Refund Policy</Link>
          <Link to="/terms" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Terms &amp; Conditions</Link>
          <Link to="/privacy" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Privacy Policy</Link>
          <Link to="/cookies" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Cookie Policy</Link>
          <Link to="/stylist-terms" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Stylist Terms</Link>
          <Link to="/partner-terms" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Partner Terms</Link>
        </div>
      </div>
      <p className="public-legal-help">
        Questions about our policies? Visit <Link to="/help">Help Center</Link> or <Link to="/contact">Contact Us</Link>.
      </p>
    </main>
  );
}
