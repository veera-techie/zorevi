import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Send } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import usePageMeta from '../../../hooks/usePageMeta';

export default function HelpPage() {
  usePageMeta({
    title: 'Help Center & Support',
    description: 'Get answers about personal stylist bookings, shopping destinations, coupons, partner onboarding, and Zorevi accounts.',
  });

  const [openFaq, setOpenFaq] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Booking & Scheduling');
  const [message, setMessage] = useState('');
  const { addToast } = useApp();

  const faqs = [
    {
      q: 'How do personal stylist sessions and pricing work?',
      a: 'Verified personal fashion stylists list their session fee and duration (typically starting from ₹499 / 2 hours). After your stylist confirms your request, you pay a 30% advance to lock the booking and settle the remaining 70% after the session.',
    },
    {
<<<<<<< HEAD
      q: 'Are the personal stylist profiles and reviews real?',
      a: 'No. Names, stock photos, specialties, verification states, ratings, reviews, prices and availability are illustrative sample data.',
    },
    {
      q: 'Does signing in or registering create an account?',
      a: 'No. Customer and personal stylist sign-in flows are local frontend demonstrations and do not create or authenticate a server account.',
=======
      q: 'Where do I meet my personal stylist?',
      a: 'You can meet your stylist at featured shopping destinations and malls (such as Inorbit Mall, The Forum Sujana Mall, or GVK One Mall), partner brand stores, or book a video styling consultation.',
    },
    {
      q: 'How do I use partner offers and coupon codes?',
      a: 'Browse active offers on the Landing Page or Offers page, click View Offer to copy the coupon code, and book a personal stylist session at the participating shopping destination or brand.',
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
    },
    {
      q: 'How do I apply as a Personal Stylist vs. Become a Partner?',
      a: 'Independent fashion stylists should use the "For Personal Stylists" link in the header (/for-personal-stylists). Shopping malls, fashion brands, and retail stores should use "Become a Partner" (/partners).',
    },
    {
<<<<<<< HEAD
      q: 'Can I cancel or reschedule a session?',
      a: 'Open My Bookings, choose a booking, then use Reschedule Session or Cancel Booking. These controls demonstrate the intended flow; this prototype does not create a real appointment.',
    },
    {
      q: 'Are brand or mall partner sessions available now?',
      a: 'Not yet. Partner cards and weekend hours are previews only; confirmed partners and real availability will be shown when they are arranged.',
    },
    {
      q: 'Are mall details and photos exact?',
      a: 'Mall names link to official venue websites. The listing photos are illustrative, not photos of the named malls. Check the official sites for current venue information.',
=======
      q: 'How can I track my partner or stylist application?',
      a: 'Stylists can check status at /designer/application-status, and retail/mall partners can check live status using their Reference ID on the /partners page.',
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
    },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      addToast('Please fill out all required fields.', 'error');
      return;
    }
    addToast('Thank you! Signed-in customers can also track live support tickets under Account > Support.', 'success');
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '60px' }}>
      <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 36px' }}>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '8px' }}>
          Help &amp; Support Center
        </h1>
        <p style={{ fontSize: '1rem', color: '#6B7280' }}>
          Find answers about personal stylist bookings, shopping destinations, exclusive offers, and partnerships.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '16px' }}>
            Frequently Asked Questions
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #EDE9FE', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    style={{
                      width: '100%', padding: '16px 20px', display: 'flex', alignItems: 'center',
                      justifyContent: 'space-between', background: isOpen ? '#FAF5FF' : '#FFFFFF',
                      border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: 650,
                      fontSize: '0.95rem', color: isOpen ? '#7C3AED' : '#1E1B4B',
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 20px 18px', background: '#FAF5FF', fontSize: '0.88rem', color: '#4B5563', lineHeight: '1.6' }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE', padding: '28px', boxShadow: '0 6px 22px rgba(74, 35, 122, 0.05)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
              Send a Support Inquiry
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '20px' }}>
              Need account-specific booking help? <Link to="/customer/support" style={{ color: '#7C3AED', fontWeight: 600 }}>Open Customer Support</Link>.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="zorevi-auth-field">
                <label htmlFor="support-name">Your Name *</label>
                <input id="support-name" type="text" className="zorevi-input" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="zorevi-auth-field">
                <label htmlFor="support-email">Email Address *</label>
                <input id="support-email" type="email" className="zorevi-input" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              <div className="zorevi-auth-field">
<<<<<<< HEAD
                <label htmlFor="support-topic">Topic / Issue Type</label>
                <select
                  id="support-topic"
                  className="zorevi-input"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option>Booking & Scheduling</option>
                  <option>Mall Meeting Point Issue</option>
                  <option>Payment & Refund</option>
                  <option>Personal Stylist Verification</option>
                  <option>General Feedback</option>
=======
                <label htmlFor="support-topic">Topic</label>
                <select id="support-topic" className="zorevi-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  <option>Booking &amp; Scheduling</option>
                  <option>Shopping Destination &amp; Offers</option>
                  <option>Payment &amp; Refund</option>
                  <option>Personal Stylist Onboarding</option>
                  <option>Mall &amp; Brand Partnership</option>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
                </select>
              </div>

              <div className="zorevi-auth-field">
                <label htmlFor="support-message">Message *</label>
                <textarea id="support-message" className="zorevi-textarea" rows="4" placeholder="Describe your question..." value={message} onChange={(e) => setMessage(e.target.value)} required />
              </div>

              <button type="submit" className="zorevi-btn zorevi-btn--primary zorevi-btn--full">
                Submit Support Inquiry <Send size={15} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
