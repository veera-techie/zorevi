import { Link } from 'react-router-dom';
import usePageMeta from '../../../hooks/usePageMeta';
import './PublicDiscovery.css';

const content = {
  terms: {
    title: 'Terms & Conditions',
    intro: 'These terms govern your access to and use of Zorevi’s personal fashion stylist marketplace, shopping destination directory, and partner promotions.',
    sections: [
<<<<<<< HEAD
      ['Using this prototype', 'You may explore public previews and try the sample customer and personal stylist flows. Names, profiles, images, ratings, prices, availability and interactions are illustrative and are not offers for real services.'],
      ['Accounts and access', 'The sign-in and registration screens simulate user journeys in the browser. They do not create real accounts or provide secure authentication. Do not enter sensitive personal or payment information.'],
      ['Bookings and payments', 'Booking, pricing, availability and payment screens are demonstrations only. No appointment is made, no personal stylist is engaged and no payment is collected through this prototype.'],
      ['Changes to these terms', 'These sample terms must be reviewed and replaced with legally reviewed terms before a public production launch.'],
=======
      ['Marketplace Scope', 'Zorevi connects shoppers with independent verified personal fashion stylists and participating shopping destinations, malls, and retail brands.'],
      ['Bookings & Cancellations', 'Customers submit styling session requests with preferred dates, slots, and venues. Confirmed sessions require a 30% advance payment, with the remaining 70% payable upon session completion.'],
      ['Partner Offers & Coupons', 'Promotional discounts, free styling consultations, and coupon codes published by participating malls and brands are valid only during their listed validity windows and subject to store terms.'],
      ['Personal Stylists & Partners', 'Stylists and retail partners undergo review and verification prior to activation and must maintain accurate pricing, availability, and promotional terms.'],
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
    ],
  },
  privacy: {
    title: 'Privacy Policy',
<<<<<<< HEAD
    intro: 'This prototype is built to demonstrate Zorevi’s customer and personal stylist journeys. It is not a live marketplace or a production privacy notice.',
    sections: [
      ['Information entered in forms', 'Some demo flows may keep information in browser memory or session storage to complete the experience. Form submissions are not sent to a Zorevi production account, email, SMS or support system.'],
      ['Authentication and security', 'The sign-in, verification and account screens do not authenticate a real person. Do not enter passwords you use elsewhere, government identifiers, financial details or other sensitive information.'],
      ['Images and demo profiles', 'Personal stylist names, profile details, ratings, prices, reviews and availability are illustrative. Stock photographs do not depict or endorse the named demo profiles.'],
      ['Before launch', 'A production service needs a complete privacy notice describing real data collection, retention, sharing, security and user rights, reviewed for applicable law.'],
=======
    intro: 'Zorevi respects your privacy and handles personal account, booking, location, and application records responsibly.',
    sections: [
      ['Information We Collect', 'We collect account details, booking preferences, optional device location (used solely to display nearby stylists and shopping destinations), and onboarding application details submitted by stylists or partners.'],
      ['How Information Is Used', 'Your information powers session scheduling, stylist matching, payment receipts, booking notifications, wishlist persistence, and partnership verification.'],
      ['Security & Access Controls', 'Session cookies are HTTP-only, state-changing API requests are protected with CSRF tokens, and role-based access controls protect customer, stylist, and admin workflows.'],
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
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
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
      <p className="public-legal-help">
        Questions about our policies? Visit <Link to="/help">Help Center</Link> or <Link to="/contact">Contact Us</Link>.
      </p>
    </main>
  );
}
