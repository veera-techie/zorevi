import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarDays, Search, ShieldCheck, Sparkles, UserRoundPlus } from 'lucide-react';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

const customerSteps = [
<<<<<<< HEAD
  { icon: Search, title: 'Explore previews', text: 'Search sample personal stylist profiles, compare specialties and browse public mall information.' },
  { icon: UserRoundPlus, title: 'Choose your customer path', text: 'Create a customer account or sign in to access the prototype’s full profile and booking screens.' },
  { icon: CalendarDays, title: 'Plan a styling session', text: 'Review the sample services and move through the demo booking flow. No real appointment or payment is created.' },
];

const designerSteps = [
  { icon: UserRoundPlus, title: 'Apply separately', text: 'Use the personal stylist application, not customer registration, to share profile, skills and portfolio details.' },
  { icon: ShieldCheck, title: 'Wait for review', text: 'Applications are intended to be reviewed before booking access is enabled. The prototype does not perform a real review.' },
  { icon: CalendarDays, title: 'Use the studio preview', text: 'Personal stylist sign-in opens the sample studio flow; it does not grant production access or receive real bookings.' },
=======
  { icon: Search, title: 'Find Your Stylist', text: 'Browse verified personal stylists near you. Explore their profiles, ratings, specialties, and session prices.' },
  { icon: CalendarDays, title: 'Book a Session', text: 'Choose your preferred personal stylist, occasion, date, time slot, and shopping destination.' },
  { icon: Sparkles, title: 'Meet & Shop', text: 'Meet your stylist at a selected mall or partner store and enjoy personalized outfit recommendations and exclusive offers.' },
];

const stylistSteps = [
  { icon: UserRoundPlus, title: 'Apply as a Personal Stylist', text: 'Share your background, specialties, session pricing, and portfolio through our dedicated stylist registration.' },
  { icon: ShieldCheck, title: 'Verification & Review', text: 'Our admin team reviews credentials and portfolio submissions before enabling your verified stylist profile.' },
  { icon: CalendarDays, title: 'Manage Sessions & Earnings', text: 'Set your weekly availability, link preferred malls, respond to requests, and track completed session payouts.' },
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
];

const partnerSteps = [
  { icon: Building2, title: 'Submit Partnership Request', text: 'Shopping malls, fashion brands, and retail stores apply through our dedicated Become a Partner onboarding flow.' },
  { icon: ShieldCheck, title: 'Verify Stores & Offers', text: 'Confirm participating stores, personal stylist availability timings, and exclusive customer coupons.' },
  { icon: Sparkles, title: 'Welcome Shoppers', text: 'Appear across Zorevi destinations and promotional carousels to drive higher-intent in-store footfall.' },
];

function StepGroup({ eyebrow, title, steps, action, to }) {
  return (
    <section className="public-steps-panel">
      <div className="public-section-heading">
        <div><p className="discovery-eyebrow">{eyebrow}</p><h2>{title}</h2></div>
        <Link to={to} className="zorevi-btn zorevi-btn--outline">{action} <ArrowRight size={15} /></Link>
      </div>
      <ol className="public-step-grid">
        {steps.map(({ icon: Icon, title: stepTitle, text }, index) => (
          <li key={stepTitle} className="public-info-card">
            <span className="public-step-number">0{index + 1}</span>
            <span className="public-info-card__icon"><Icon size={20} /></span>
            <h3>{stepTitle}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function HowItWorksPage() {
  usePageMeta({
    title: 'How Zorevi Works',
    description: 'Learn how customers, personal fashion stylists, and retail partners connect on Zorevi for personalized shopping experiences.',
  });

  return (
    <main className="discovery-page public-info-page">
      <header className="public-info-hero">
<<<<<<< HEAD
        <p className="discovery-eyebrow">Fashion for everyone</p>
        <h1>One place to explore. Two clear ways to join.</h1>
        <p>Customers discover styling options. Personal stylists have a separate application and studio sign-in. This page describes the intended experience in the Zorevi prototype.</p>
      </header>
      <p className="discovery-demo-notice" role="note">{discoveryDemoNotice} All account, booking and application interactions shown here are frontend demos.</p>
      <div className="public-steps-stack">
        <StepGroup title="For customers" steps={customerSteps} action="Explore personal stylists" to="/explore/designers" />
        <StepGroup title="For personal stylists" steps={designerSteps} action="For personal stylists" to="/for-designers" />
=======
        <p className="discovery-eyebrow">PERSONALIZED SHOPPING WORKFLOW</p>
        <h1>How Zorevi Works</h1>
        <p>One marketplace connecting shoppers, verified personal fashion stylists, and premier shopping destinations.</p>
      </header>
      <div className="public-steps-stack" style={{ marginTop: '24px' }}>
        <StepGroup eyebrow="FOR SHOPPERS" title="Your Personalized Shopping Journey" steps={customerSteps} action="Find Personal Stylists" to="/personal-stylists" />
        <StepGroup eyebrow="FOR PERSONAL STYLISTS" title="Build Your Styling Practice" steps={stylistSteps} action="For Personal Stylists" to="/for-personal-stylists" />
        <StepGroup eyebrow="FOR MALLS & BRANDS" title="Partner with Zorevi" steps={partnerSteps} action="Become a Partner" to="/partners" />
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
      </div>
    </main>
  );
}
