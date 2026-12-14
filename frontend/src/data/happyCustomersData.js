/**
 * Structured Customer Stories dataset for the Happy Customers glassmorphism experience.
 * Marked explicitly with isDemo: true until genuine published customer stories are provided.
 */
export const DEMO_CUSTOMER_STORIES = [
  {
    id: 'demo-story-ananya',
    name: 'Ananya',
    city: 'Hyderabad',
    occasion: 'Wedding Shopping',
    rating: 5,
    review: 'Finding the perfect outfits became so much easier with my personal stylist.',
    image: '/assets/images/customer-story-ananya.jpg',
    alt: 'Ananya wearing contemporary pastel ethnic clothing after wedding shopping in Hyderabad',
    shape: 'oval',
    isDemo: true,
  },
  {
    id: 'demo-story-rahul',
    name: 'Rahul',
    city: 'Bengaluru',
    occasion: "Men's Styling",
    rating: 5,
    review: 'I saved time and finally found outfits that matched my personality.',
    image: '/assets/images/customer-story-rahul.jpg',
    alt: 'Rahul styled in smart casual menswear for his personal wardrobe refresh in Bengaluru',
    shape: 'arch',
    isDemo: true,
  },
  {
    id: 'demo-story-priya-arjun',
    name: 'Priya & Arjun',
    city: 'Hyderabad',
    occasion: 'Couple Shopping',
    rating: 5,
    review: 'Shopping together became a fun and stress-free experience.',
    image: '/assets/images/customer-story-priya-arjun.jpg',
    alt: 'Priya and Arjun wearing coordinated pastel ivory and lilac occasionwear',
    shape: 'circle',
    isDemo: true,
  },
  {
    id: 'demo-story-sneha',
    name: 'Sneha',
    city: 'Chennai',
    occasion: 'Casual Styling',
    rating: 5,
    review: 'My stylist understood my preferences and helped me discover a completely new look.',
    image: '/assets/images/customer-story-sneha.jpg',
    alt: 'Sneha dressed in contemporary western casual luxury clothing in Chennai',
    shape: 'pebble',
    isDemo: true,
  },
  {
    id: 'demo-story-kavya',
    name: 'Kavya',
    city: 'Mumbai',
    occasion: 'Family Shopping',
    rating: 5,
    review: 'One shopping experience, multiple perfect outfits for the whole family.',
    image: '/assets/images/customer-story-kavya.jpg',
    alt: 'Kavya wearing refined family occasion attire styled in Mumbai',
    shape: 'petal',
    isDemo: true,
  },
  {
    id: 'demo-story-meera',
    name: 'Meera',
    city: 'Pune',
    occasion: 'Office Wear',
    rating: 5,
    review: 'I finally found a style that feels comfortable, confident, and completely me.',
    image: '/assets/images/customer-story-meera.jpg',
    alt: 'Meera in sophisticated tailored champagne-ivory office wear in Pune',
    shape: 'oval',
    isDemo: true,
  },
];

/**
 * Combines genuine published backend website reviews (when available) with demo stories
 * so real endorsements surface first without ever labeling demo entries as verified bookings.
 */
export function buildCustomerStories(liveReviews = []) {
  const realStories = (Array.isArray(liveReviews) ? liveReviews : [])
    .filter((item) => item && item.comment && String(item.comment).trim().length > 0)
    .map((item, idx) => {
      const demoTemplate = DEMO_CUSTOMER_STORIES[idx % DEMO_CUSTOMER_STORIES.length];
      return {
        id: item.id || `live-story-${idx}`,
        userId: item.customerId || null,
        name: item.customerName || 'Zorevi Shopper',
        city: item.city || demoTemplate.city,
        occasion: item.occasion || 'Personal Styling',
        rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
        review: String(item.comment).trim(),
        image: demoTemplate.image,
        alt: `${item.customerName || 'Zorevi customer'} styling story portrait`,
        shape: demoTemplate.shape,
        isDemo: false,
      };
    });

  if (realStories.length >= 6) {
    return realStories.slice(0, 6);
  }
  if (realStories.length > 0) {
    return [...realStories, ...DEMO_CUSTOMER_STORIES.slice(0, 6 - realStories.length)];
  }
  return DEMO_CUSTOMER_STORIES;
}
