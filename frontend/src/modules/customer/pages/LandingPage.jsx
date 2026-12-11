<<<<<<< HEAD
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MapPin, Search, Sparkles, Star } from 'lucide-react';
import BookingModal from '../../../components/cards/BookingModal';
import PublicDesignerCard from '../../../components/cards/PublicDesignerCard';
import PublicMallCard from '../../../components/cards/PublicMallCard';
import { useApp } from '../../../context/AppContext';
import usePublicDesigners from '../../../hooks/usePublicDesigners';
import { mergeWithDemoDesigners } from '../../../services/publicDesignersService';
import apiClient from '../../../services/apiClient';
import { discoveryCategories, designerStyleFilters, ensureUniqueStylistImages, publicDesigners, publicMalls } from '../../../services/publicDiscoveryData';
import './LandingPage.css';
=======
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  Zap,
} from "lucide-react";
import BookingModal from "../../../components/cards/BookingModal";
import OfferDetailsModal from "../../../components/cards/OfferDetailsModal";
import PublicDesignerCard from "../../../components/cards/PublicDesignerCard";
import HeroParticlesCanvas from "../../../components/hero/HeroParticlesCanvas";
import HappyCustomersSection from "../../../components/testimonials/HappyCustomersSection";
import {
  RevealSection,
  SkeletonCard,
} from "../../../components/common/MotionPrimitives";
import ImageWithFallback from "../../../components/common/ImageWithFallback";
import { useApp } from "../../../context/AppContext";
import usePageMeta from "../../../hooks/usePageMeta";
import usePublicDesigners from "../../../hooks/usePublicDesigners";
import apiClient from "../../../services/apiClient";
import { CITIES } from "../../../constants";
import "./LandingPage.css";
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

const HERO_EXPERIENCES = [
  {
    id: "festive",
    shortLabel: "Festival Shopping",
    eyebrow: "Signature Styling",
    title: "Festive, Bridal & Trousseau Edits",
    subtitle:
      "Handpicked silhouettes, saree drapes & jewellery pairings curated for celebrations.",
    searchTerm: "Festive",
    sessionMeta: "2-Hr Guided Store Walk • From ₹499",
    image: "/assets/images/hero-personal-stylist.jpg",
    alt: "Personal fashion stylist assisting a customer with an embroidered pastel lavender outfit in a modern Indian fashion boutique",
  },
  {
    id: "wedding",
    shortLabel: "Wedding Shopping",
    eyebrow: "Ceremony Wardrobe",
    title: "Groom & Family Wedding Styling",
    subtitle:
      "Coordinate sherwanis, bandhgalas and reception tailoring effortlessly across boutiques.",
    searchTerm: "Wedding",
    sessionMeta: "Bespoke Store Matching • Malls & Studios",
    image: "/assets/images/hero-exp-wedding-sherwani.jpg",
    alt: "Personal stylist fitting an ivory embroidered sherwani for a wedding celebration",
  },
  {
    id: "personal-styling",
    shortLabel: "Personal Styling",
    eyebrow: "1-on-1 Styling Session",
    title: "Personal Styling & Wardrobe Edits",
    subtitle:
      "Curated silhouettes, wardrobe pairings, and confident tailored fits crafted for your lifestyle.",
    searchTerm: "Styling",
    sessionMeta: "Tailored Fit & Capsule Session • Partner Brands",
    image: "/assets/images/hero-exp-suit-fitting.jpg",
    alt: "Personal fashion stylist guiding a customer through tailored outfits in a modern boutique",
  },
  {
    id: "casual",
    shortLabel: "Casual & Resort",
    eyebrow: "Everyday Polish",
    title: "Weekend Mall & Holiday Looks",
    subtitle:
      "Relaxed silhouettes, colour-matched layers and exclusive partner discounts while you shop.",
    searchTerm: "Casual",
    sessionMeta: "Personal Concierge • Instant Booking",
    image: "/assets/images/hero-exp-casual-shopping.jpg",
    alt: "Personal stylist helping a shopper pick casual curated outfits in a contemporary store",
  },
];

const STYLE_JOURNEY_STEPS = [
  "Find your look.",
  "Book your stylist.",
  "Meet & Shop.",
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: "Find Your Stylist",
    description:
      "Browse verified personal stylists near you. Explore their profiles, ratings, specialties and session prices.",
    image: "/assets/images/how-step-1.jpg",
    alt: "Customer browsing personal fashion stylist profiles on a smartphone in a sunlit cafe",
    ctaLabel: "Browse Personal Stylists",
    ctaTo: "/personal-stylists",
    highlight:
      "Verified profiles with specialties, ratings & transparent session pricing",
  },
  {
    step: 2,
    title: "Book a Session",
    description:
      "Choose your preferred stylist, date, time and meeting location.",
    image: "/assets/images/how-step-2.jpg",
    alt: "Curated lavender fabric swatches and sleek appointment booking planner on a marble table",
    ctaLabel: "Explore Availability",
    ctaTo: "/personal-stylists",
    highlight:
      "Pick your occasion, 2-hour or custom slot, and preferred shopping mall or store",
  },
  {
    step: 3,
    title: "Meet & Shop",
    description:
      "Meet your stylist at a selected mall or partner store and enjoy personalized shopping assistance.",
    image: "/assets/images/how-step-3.jpg",
    alt: "Personal fashion stylist showing curated outfits to a smiling customer inside a boutique",
    ctaLabel: "Discover Shopping Destinations",
    ctaTo: "/explore/fashion-hubs",
    highlight:
      "Guided try-ons, silhouette advice, and exclusive partner store privileges",
  },
  {
    step: 4,
    title: "Discover Your Style",
    description:
      "Discover outfits that match your personality, occasion and budget.",
    image: "/assets/images/how-step-4.jpg",
    alt: "Customer and personal stylist admiring curated casual outfits in a modern boutique",
    ctaLabel: "See Exclusive Offers",
    ctaTo: "/offers",
    highlight:
      "Walk away confident with outfits tailored to your occasion and wardrobe budget",
  },
];

<<<<<<< HEAD
const SAMPLE_TESTIMONIALS = [
  { id: 'sample-1', customerName: 'Sample customer', rating: 5, comment: 'A personal stylist helped me find an outfit that felt comfortable and true to my style.' },
  { id: 'sample-2', customerName: 'Sample customer', rating: 5, comment: 'The shopping plan made choosing a look for a special occasion feel much easier.' },
  { id: 'sample-3', customerName: 'Sample customer', rating: 5, comment: 'I appreciated having thoughtful suggestions that worked for my budget and schedule.' },
];

const HOW_IT_WORKS_STEPS = [
  { number: '01', title: 'Explore personal stylists', text: 'Browse specialties, sample profiles and fashion hubs around your city.' },
  { number: '02', title: 'Choose a session', text: 'Pick a stylist and share your occasion, preferences and ideal meeting time.' },
  { number: '03', title: 'Enjoy a personal edit', text: 'Meet at a participating fashion hub or agree on another session format.' },
];

const loadSavedDesignerSocialAccounts = () => {
  try {
    const savedProfile = JSON.parse(localStorage.getItem('zorevi-designer-profile') || '{}');
    return savedProfile?.socialAccounts || {};
  } catch {
    return {};
  }
};
=======
const TRUST_PILLARS = [
  { icon: Tag, label: "Exclusive Store Offers & Coupons" },
  { icon: ShieldCheck, label: "Certified Personal Stylists" },
  { icon: Building2, label: "Top Malls & Brand Stores" },
  { icon: Zap, label: "Personalized Shopping Experience" },
];
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

export default function LandingPage() {
  usePageMeta({
    title: "Your Personal Stylist. Your Shopping Experience.",
    description:
      "Shop smarter with expert personal fashion stylists who help you find the right look across top malls, brand stores, and fashion hubs.",
  });

  const { selectedCity, addToast } = useApp();
  const [locationFilter, setLocationFilter] = useState(selectedCity || "all");
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recommended");

  useEffect(() => {
    setLocationFilter(selectedCity || "all");
  }, [selectedCity]);

  const queryCity = locationFilter === "all" ? "" : locationFilter;
  const {
    designers: liveDesigners,
    loading: loadingDesigners,
    error: designerLoadError,
  } = usePublicDesigners(queryCity);

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [offers, setOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [websiteReviews, setWebsiteReviews] = useState([]);

  const [bookingDesigner, setBookingDesigner] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [isStylistProgramOpen, setIsStylistProgramOpen] = useState(false);

  // Interactive Hero Showcase & zero-re-render pointer physics refs
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [journeyStep, setJourneyStep] = useState(0);
  const heroBandRef = useRef(null);

  // Interactive How Zorevi Works state
  const [activeStep, setActiveStep] = useState(0);
  const [isStepsPaused, setIsStepsPaused] = useState(false);

  // Promotional Carousel & Brand/Mall interactive media state
  const promoTrackRef = useRef(null);
  const [isPromoPaused, setIsPromoPaused] = useState(false);
  const [isPromoManualPaused, setIsPromoManualPaused] = useState(false);
  const [promoMediaMode, setPromoMediaMode] = useState({});

  const [autoMotionDisabled, setAutoMotionDisabled] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () =>
      setAutoMotionDisabled(motionQuery.matches);
    updateMotionPreference();
    motionQuery.addEventListener("change", updateMotionPreference);
    return () =>
      motionQuery.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    let active = true;
<<<<<<< HEAD
    apiClient.get('/public/website-reviews').then(({ data }) => {
      if (active && Array.isArray(data)) setWebsiteReviews(data);
    }).catch((error) => {
      if (active) addToast(error.message || 'Could not load customer reviews.', 'error');
    });
    return () => { active = false; };
  }, [addToast]);

  // Shopping experience carousel state
  const [currentExpSlide, setCurrentExpSlide] = useState(0);
  const [isExpHovered, setIsExpHovered] = useState(false);
  const [expProgressKey, setExpProgressKey] = useState(0);

  useEffect(() => {
    if (isExpHovered) return;
    const timer = setInterval(() => {
      setCurrentExpSlide((prev) => (prev + 1) % SHOPPING_EXPERIENCES.length);
      setExpProgressKey((prev) => prev + 1);
    }, 6000);
    return () => clearInterval(timer);
  }, [isExpHovered]);

  useEffect(() => {
    const home = homeRef.current;
    const cursor = cursorRef.current;
    const supportsDecorativeCursor = window.matchMedia(
      '(pointer: fine) and (prefers-reduced-motion: no-preference)',
    ).matches;

    if (!home || !cursor || !supportsDecorativeCursor) return undefined;

    const handlePointerMove = (event) => {
      cursor.style.left = `${event.clientX + 16}px`;
      cursor.style.top = `${event.clientY + 13}px`;
      cursor.classList.add('is-visible');
    };
    const handlePointerLeave = () => cursor.classList.remove('is-visible');

    home.addEventListener('pointermove', handlePointerMove, { passive: true });
    home.addEventListener('pointerleave', handlePointerLeave);

=======
    setLoadingHubs(true);
    apiClient
      .get(`/catalog/hubs?city=${encodeURIComponent(selectedCity || "")}`)
      .then(async ({ data }) => {
        let rows = Array.isArray(data) ? data : [];
        if (rows.length === 0 && selectedCity) {
          const fallback = await apiClient.get("/catalog/hubs");
          rows = Array.isArray(fallback.data) ? fallback.data : [];
        }
        if (active) setHubs(rows);
      })
      .catch(() => {
        if (active) setHubs([]);
      })
      .finally(() => {
        if (active) setLoadingHubs(false);
      });
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
    return () => {
      active = false;
    };
  }, [selectedCity]);

  useEffect(() => {
    let active = true;
    setLoadingOffers(true);
    apiClient
      .get("/catalog/offers")
      .then(({ data }) => {
        if (active && Array.isArray(data)) setOffers(data);
      })
      .catch(() => {
        if (active) setOffers([]);
      })
      .finally(() => {
        if (active) setLoadingOffers(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get("/public/website-reviews")
      .then(({ data }) => {
        if (active && Array.isArray(data)) setWebsiteReviews(data);
      })
      .catch(() => {
        if (active) setWebsiteReviews([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isHeroPaused || autoMotionDisabled) return undefined;
    const timer = window.setInterval(() => {
      setActiveHeroIndex((prev) => (prev + 1) % HERO_EXPERIENCES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isHeroPaused, autoMotionDisabled]);

  useEffect(() => {
    if (autoMotionDisabled) return undefined;
    const timer = window.setInterval(() => {
      setJourneyStep((prev) => (prev + 1) % STYLE_JOURNEY_STEPS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [autoMotionDisabled]);

  useEffect(() => {
    if (isStepsPaused || autoMotionDisabled) return undefined;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % HOW_IT_WORKS_STEPS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isStepsPaused, autoMotionDisabled]);

  useEffect(() => {
    if (
      isPromoPaused ||
      isPromoManualPaused ||
      offers.length === 0 ||
      autoMotionDisabled
    )
      return undefined;
    const track = promoTrackRef.current;
    if (!track) return undefined;

    let rafId;
    let lastTs = 0;

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;

      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > track.clientWidth + 8) {
        const nextLeft = track.scrollLeft + dt * 0.045;
        track.scrollLeft =
          nextLeft >= halfWidth ? nextLeft - halfWidth : nextLeft;
      } else if (track.scrollWidth > track.clientWidth + 8) {
        const maxScroll = track.scrollWidth - track.clientWidth;
        const nextLeft = track.scrollLeft + dt * 0.04;
        track.scrollLeft = nextLeft >= maxScroll ? 0 : nextLeft;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPromoPaused, isPromoManualPaused, offers.length, autoMotionDisabled]);

  const filteredStylists = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return liveDesigners
      .filter((stylist) => {
        if (!query) return true;
        return [
          stylist.name,
          stylist.title,
          stylist.city,
          stylist.bio,
          ...(stylist.specializations || []),
          ...(stylist.meetingLocations || []),
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        );
      })
      .filter((stylist) => {
        if (ratingFilter === "4.5")
          return stylist.rating >= 4.5 || stylist.reviewCount === 0;
        if (ratingFilter === "4.0")
          return stylist.rating >= 4.0 || stylist.reviewCount === 0;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "rating")
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
        if (sortBy === "price-low")
          return (a.startingPrice || Infinity) - (b.startingPrice || Infinity);
        if (sortBy === "price-high")
          return (b.startingPrice || 0) - (a.startingPrice || 0);
        return (
          (b.available ? 1 : 0) - (a.available ? 1 : 0) || b.rating - a.rating
        );
      });
  }, [
    liveDesigners,
    searchQuery,
    ratingFilter,
    sortBy,
  ]);

  const hubsById = useMemo(() => {
    const map = new Map();
    hubs.forEach((hub) => {
      if (hub?.id) map.set(hub.id, hub);
    });
    return map;
  }, [hubs]);

  const offersByHub = useMemo(() => {
    const map = new Map();
    offers.forEach((offer) => {
      if (offer.hubId && !map.has(offer.hubId)) {
        map.set(offer.hubId, offer);
      }
    });
    return map;
  }, [offers]);

  const loopedOffers = useMemo(() => {
    if (offers.length === 0) return [];
    return [...offers, ...offers];
  }, [offers]);

  const featuredHubs = useMemo(() => {
    const priorityIds = [
      "mall-003",
      "mall-002",
      "mall-007",
      "mall-008",
      "mall-006",
    ];
    const sorted = [...hubs].sort((a, b) => {
      const ia = priorityIds.indexOf(a.id);
      const ib = priorityIds.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return Number(b.rating || 0) - Number(a.rating || 0);
    });
    return sorted.slice(0, 4);
  }, [hubs]);

  const scrollPromoTrack = (direction) => {
    const track = promoTrackRef.current;
    if (!track) return;
    const stepDistance = Math.max(300, Math.round(track.clientWidth * 0.55));
    const halfWidth = track.scrollWidth / 2;
    if (
      direction < 0 &&
      track.scrollLeft <= 12 &&
      halfWidth > track.clientWidth
    ) {
      track.scrollLeft = halfWidth;
    }
    track.scrollBy({
      left: direction * stepDistance,
      behavior: autoMotionDisabled ? "auto" : "smooth",
    });
  };

  const toggleOfferMediaMode = (offerId, targetMode) => {
    setPromoMediaMode((prev) => {
      const current = prev[offerId] || "brand";
      const next = targetMode || (current === "brand" ? "mall" : "brand");
      return { ...prev, [offerId]: next };
    });
  };

  const scrollToSection = (sectionId) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({
        behavior: autoMotionDisabled ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const handleHeroStyleFilter = (experience) => {
    setSearchQuery(experience.searchTerm);
    setLocationFilter("all");
    scrollToSection("personal-stylists-section");
    addToast(
      `Showing personal stylists specializing in ${experience.shortLabel}.`,
      "info",
    );
  };

  const handleBook = (stylist) => {
    setBookingDesigner(stylist);
    setBookingOpen(true);
  };

  const hasActiveStylistFilters = Boolean(
    searchQuery.trim() ||
    ratingFilter !== "all" ||
    sortBy !== "recommended" ||
    (locationFilter !== (selectedCity || "all") && locationFilter !== "all"),
  );

  const clearStylistFilters = () => {
    setSearchQuery("");
    setRatingFilter("all");
    setSortBy("recommended");
    setLocationFilter(selectedCity || "all");
  };

  const currentHeroData = HERO_EXPERIENCES[activeHeroIndex];
  const featuredHeroStylist = useMemo(() => {
    if (!Array.isArray(liveDesigners) || liveDesigners.length === 0)
      return null;
    const term = currentHeroData.searchTerm.toLowerCase();
    const matched = liveDesigners.find((stylist) =>
      [stylist.title, ...(stylist.specializations || [])].some((val) =>
        String(val || "")
          .toLowerCase()
          .includes(term),
      ),
    );
    return matched || liveDesigners[0];
  }, [liveDesigners, currentHeroData]);

  const currentStepData = HOW_IT_WORKS_STEPS[activeStep];

  return (
<<<<<<< HEAD
    <main className="public-home" ref={homeRef}>
      <div className="public-home__ambience" aria-hidden="true">
        <Sparkles className="public-home__ambient-star public-home__ambient-star--one" />
        <Sparkles className="public-home__ambient-star public-home__ambient-star--two" />
        <Sparkles className="public-home__ambient-star public-home__ambient-star--three" />
      </div>
      <div className="public-home__cursor" ref={cursorRef} aria-hidden="true">
        <svg viewBox="0 0 40 40" focusable="false">
          <path d="M18.5 18.5C16.2 9.4 8.5 5.8 5.4 9.4c-3.1 3.7 1.8 10.1 12.1 11.7C7.2 23 5.5 29.8 9.5 32.4c3.8 2.4 9.3-2.7 10.5-10.4 1.2 7.7 6.7 12.8 10.5 10.4 4-2.6 2.3-9.4-8-11.3 10.3-1.6 15.2-8 12.1-11.7-3.1-3.6-10.8 0-13.1 9.1-.2-3.2-.8-5.8-1.5-8-.7 2.2-1.3 4.8-1.5 8Z" fill="url(#home-butterfly-gradient)" />
          <path d="M20 18.5c-1.3 3.4-1.3 7 0 10.5 1.3-3.5 1.3-7.1 0-10.5Z" fill="#5420A3" />
          <defs>
            <linearGradient id="home-butterfly-gradient" x1="6" y1="8" x2="35" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C084FC" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
        </svg>
        <span className="public-home__cursor-star public-home__cursor-star--one">✦</span>
        <span className="public-home__cursor-star public-home__cursor-star--two">✧</span>
      </div>
      <div className="public-home__inner">
        <section className="public-hero" aria-labelledby="public-home-title">
          {/* Left Column: Original Text & Actions Kept Intact (As Is) */}
          <div className="public-hero__copy">
            <p className="discovery-eyebrow">
              <Sparkles size={15} /> PERSONAL STYLE, MADE MORE ACCESSIBLE
            </p>
            <h1 id="public-home-title">
              Find your style with <span>Zorevi.</span>
            </h1>
            <p className="public-hero__description">
              Discover personal stylists and styling ideas for every person, identity and occasion.
            </p>
            <div className="public-hero__actions">
              <Link to="/explore/designers" className="zorevi-btn zorevi-btn--primary public-hero__primary">
                Explore Personal Stylists <ArrowRight size={17} />
              </Link>
              <Link to="/explore/fashion-hubs" className="zorevi-btn zorevi-btn--outline">
                <MapPin size={16} /> Find Nearby Fashion Hubs
              </Link>
            </div>
            <div className="public-hero__location">
              <MapPin size={15} />
              <span>
                Exploring near <strong>{userLocation?.locality ? `${userLocation.locality}, ${userLocation.city || selectedCity}` : selectedCity}</strong>
              </span>
              {userLocation?.isDetected && (
                <span className="public-hero__gps-pill" style={{ marginLeft: '6px', fontSize: '0.7rem', padding: '2px 7px', background: '#ECFDF5', color: '#059669', borderRadius: '999px', fontWeight: 600 }}>
                  ✓ GPS Active
                </span>
              )}
            </div>
=======
    <main className="public-home">
      {/* ============================================================
          1. ZOREVI LUXURY EDITORIAL & PARTICLE PHYSICS HERO
         ============================================================ */}
      <section
        ref={heroBandRef}
        className="public-hero-band"
        data-theme={currentHeroData.id}
        aria-labelledby="public-home-title"
      >
        <div className="public-hero-band__mesh" aria-hidden="true">
          <span className="public-hero-band__cursor-light" />
          <div className="public-hero-band__depth-bg">
            <span className="public-hero-band__ribbon public-hero-band__ribbon--one" />
            <span className="public-hero-band__ribbon public-hero-band__ribbon--two" />
            <span className="public-hero-band__orb public-hero-band__orb--one" />
            <span className="public-hero-band__orb public-hero-band__orb--two" />
            <span className="public-hero-band__orb public-hero-band__orb--three" />
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          </div>
        </div>

        <HeroParticlesCanvas
          parallaxTargetRef={heroBandRef}
          reducedMotion={autoMotionDisabled}
        />

        <div className="public-hero-waves" aria-hidden="true">
          <div className="public-hero-wave-layer public-hero-wave-layer--mid">
            <svg
              className="public-hero-wave public-hero-wave--mid"
              viewBox="0 0 2880 140"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="zoreviWaveMidGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="rgba(237, 233, 254, 0.65)" />
                  <stop offset="50%" stopColor="rgba(245, 240, 255, 0.85)" />
                  <stop offset="100%" stopColor="rgba(237, 233, 254, 0.65)" />
                </linearGradient>
              </defs>
              <path
                fill="url(#zoreviWaveMidGrad)"
                d="M0,78 C360,126 720,28 1080,78 C1260,104 1350,94 1440,78 C1800,126 2160,28 2520,78 C2700,104 2790,94 2880,78 L2880,140 L0,140 Z"
              />
            </svg>
          </div>
          <div className="public-hero-wave-layer public-hero-wave-layer--front">
            <svg
              className="public-hero-wave public-hero-wave--front"
              viewBox="0 0 2880 140"
              preserveAspectRatio="none"
            >
              <path
                fill="#ffffff"
                d="M0,92 C360,42 720,128 1080,88 C1260,68 1350,80 1440,92 C1800,42 2160,128 2520,88 C2700,68 2790,80 2880,92 L2880,140 L0,140 Z"
              />
            </svg>
          </div>
        </div>

        <div className="public-hero-band__inner">
          <div className="public-hero__copy">
            <p className="public-hero__eyebrow">
              <Sparkles size={13} /> ZOREVI · PERSONAL STYLING ATELIER
            </p>

<<<<<<< HEAD
            {/* 4 Interactive Progress Dots (2-second fill animation) */}
            <div className="public-hero__exp-dots" role="tablist" aria-label="Shopping experiences">
              {SHOPPING_EXPERIENCES.map((exp, index) => {
                const isActive = index === currentExpSlide;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${index + 1}: ${exp.category}`}
                    className={`public-hero__exp-dot ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setCurrentExpSlide(index);
                      setExpProgressKey((k) => k + 1);
                    }}
                  >
                    {isActive && !isExpHovered && (
                      <span
                        key={expProgressKey}
                        className="public-hero__exp-dot-fill"
                        style={{ animationDuration: '6000ms' }}
                      />
                    )}
                  </button>
                );
              })}
=======
            <h1 id="public-home-title">
              <span className="public-hero__line public-hero__line--1">
                <span>
                  Your{" "}
                  <span className="public-hero__headline-purple">
                    Personal Stylist.
                  </span>
                </span>
              </span>
              <span className="public-hero__line public-hero__line--2">
                <span className="public-hero__headline-accent">
                  Your Shopping Experience
                </span>
              </span>
            </h1>

            <p className="public-hero__description">
              Shop smarter with expert personal stylists who help you discover
              your perfect look.
            </p>

            <div className="public-hero__actions">
              <Link
                to="/personal-stylists"
                className="zorevi-btn zorevi-btn--primary public-hero__primary public-hero__magnetic"
              >
                <UserCheck size={17} />
                <span>Find Your Personal Stylist</span>
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/explore/fashion-hubs"
                className="zorevi-btn zorevi-btn--outline public-hero__secondary public-hero__magnetic"
              >
                <MapPin size={16} />
                <span>Discover Shopping Destinations</span>
              </Link>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            </div>
          </div>

          <div
            className="public-hero__stage"
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
            onFocusCapture={() => setIsHeroPaused(true)}
            onBlurCapture={() => setIsHeroPaused(false)}
          >
            <div className="public-hero__visual-backdrop" aria-hidden="true" />
            <div className="public-hero__tilt-plate" aria-hidden="true" />
            <span
              className="public-hero__deco public-hero__deco--ring"
              aria-hidden="true"
            />
            <span
              className="public-hero__deco public-hero__deco--dot"
              aria-hidden="true"
            />
            <Sparkles
              className="public-hero__deco public-hero__deco--star"
              size={16}
              aria-hidden="true"
            />

            <div className="public-hero__visual-frame">
              {HERO_EXPERIENCES.map((exp, idx) => (
                <img
                  key={exp.id}
                  src={exp.image}
                  alt={exp.alt}
                  className={`public-hero__visual-img ${idx === activeHeroIndex ? "is-active" : ""}`}
                  loading={idx === 0 ? "eager" : "lazy"}
                />
              ))}
              <span className="public-hero__scene-tag">
                <Sparkles size={12} /> {currentHeroData.eyebrow}
              </span>

              <div className="public-hero__campaign-dock" aria-live="polite">
                {!isHeroPaused && !autoMotionDisabled && (
                  <span
                    key={currentHeroData.id}
                    className="public-hero__auto-progress"
                    aria-hidden="true"
                  />
                )}
                <div className="public-hero__campaign-copy">
                  <strong>{currentHeroData.title}</strong>
                  <span>{currentHeroData.sessionMeta}</span>
                </div>
                <div className="public-hero__campaign-actions">
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--primary public-hero__showcase-btn"
                    onClick={() => handleHeroStyleFilter(currentHeroData)}
                  >
                    <span>Explore {currentHeroData.shortLabel}</span>
                    <ArrowRight size={14} />
                  </button>
                  <div className="public-hero__visual-arrows">
                    <button
                      type="button"
                      aria-label="Previous styling look"
                      onClick={() =>
                        setActiveHeroIndex(
                          (prev) =>
                            (prev - 1 + HERO_EXPERIENCES.length) %
                            HERO_EXPERIENCES.length,
                        )
                      }
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next styling look"
                      onClick={() =>
                        setActiveHeroIndex(
                          (prev) => (prev + 1) % HERO_EXPERIENCES.length,
                        )
                      }
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {featuredHeroStylist && (
              <Link
                to={`/designers/${featuredHeroStylist.id}`}
                className="public-hero__float-card public-hero__float-stylist"
                aria-label={`View personal stylist ${featuredHeroStylist.name}`}
              >
                <ImageWithFallback
                  src={featuredHeroStylist.image || featuredHeroStylist.avatar}
                  alt={featuredHeroStylist.name}
                  fallbackType="designer"
                  className="public-hero__float-avatar"
                />
                <div className="public-hero__float-stylist-info">
                  <strong>
                    {featuredHeroStylist.name}
                    <CheckCircle2
                      size={13}
                      className="public-hero__verified-icon"
                      aria-label="Verified"
                    />
                  </strong>
                  <span>Personal Stylist · {featuredHeroStylist.city}</span>
                </div>
              </Link>
            )}

            <div
              className="public-hero__float-card public-hero__float-journey"
              aria-label="Your Style Journey"
            >
              <div className="public-hero__float-journey-head">
                <Sparkles size={12} />
                <span>Your Style Journey</span>
              </div>
              <ol className="public-hero__journey-list">
                {STYLE_JOURNEY_STEPS.map((label, idx) => (
                  <li
                    key={label}
                    className={idx === journeyStep ? "is-active" : ""}
                  >
                    <span
                      className="public-hero__journey-dot"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="public-hero__scroll-cue"
          onClick={() => scrollToSection("personal-stylists-section")}
          aria-label="Scroll down to discover personal stylists"
        >
          <span>Scroll to explore</span>
          <ChevronDown size={14} />
        </button>
      </section>

      <div className="public-home__inner">
        {/* ============================================================
            2. PERSONAL STYLISTS NEAR YOU
           ============================================================ */}
        <RevealSection
          as="section"
          id="personal-stylists-section"
          className="public-discovery-section"
          aria-labelledby="public-stylists-title"
        >
          <div className="public-section-heading">
            <div>
<<<<<<< HEAD
              <p className="discovery-eyebrow">Explore your next look</p>
              <h2 id="public-designers-title">Personal Stylists near {selectedCity}</h2>
            </div>
            <Link to="/explore/designers" className="public-section-link">See all personal stylists <ArrowRight size={15} /></Link>
          </div>

          <div className="discovery-chip-row public-home__categories" role="group" aria-label="Filter personal stylists by style">
            {designerStyleFilters.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`discovery-chip ${selectedCategory === category.id ? 'is-active' : ''}`}
                aria-pressed={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.label}
              </button>
            ))}
          </div>

          <div className="public-home__controls">
            <label className="discovery-search">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search personal stylists, styles or areas</span>
              <input
                type="search"
                placeholder="Search personal stylists, styles or areas"
=======
              <p className="discovery-eyebrow">FIND THE RIGHT STYLE NEAR YOU</p>
              <h2 id="public-stylists-title">Personal Stylists Near You</h2>
              <p className="public-section-subtitle">
                Find verified personal stylists who understand your style,
                occasion and budget.
              </p>
            </div>
            <Link to="/personal-stylists" className="public-section-link">
              See all Personal Stylists <ArrowRight size={15} />
            </Link>
          </div>

          <div className="public-stylist-toolbar">
            <label className="discovery-search">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">
                Search by stylist name, specialization, or occasion
              </span>
              <input
                type="search"
                placeholder="Search by stylist name, specialization, occasion (e.g., wedding, festive, corporate)..."
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>

            <label className="discovery-sort">
<<<<<<< HEAD
              <span className="sr-only">Sort personal stylists</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="recommended">Recommended</option>
                <option value="rating">Highest rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="experience">Most experience</option>
              </select>
            </label>
            <span className="public-home__count" aria-live="polite">{filteredDesigners.length} personal stylists</span>
          </div>

          {loadingDesigners && <p role="status">Refreshing personal stylist profiles…</p>}
          {designerLoadError && <p role="alert">Live personal stylist profiles could not be refreshed. Showing available profiles instead.</p>}

          {filteredDesigners.length ? (
            <div className="public-designer-grid">
              {ensureUniqueStylistImages(filteredDesigners.slice(0, 4)).map((designer) => {
                const cardDesigner = designer.id === 'des-001'
                  ? { ...designer, socialAccounts: { ...designer.socialAccounts, ...savedDesignerSocialAccounts } }
                  : designer;
                return <PublicDesignerCard key={designer.id} designer={cardDesigner} onBook={handleBook} />;
              })}
            </div>
          ) : (
            <div className="discovery-empty">
              <h3>No personal stylists for this search</h3>
              <p>Try another style or select a different city.</p>
              <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}>
                Clear filters
=======
              <span className="sr-only">Filter by location</span>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label="Filter by city"
              >
                <option value="all">All Cities</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>

            <label className="discovery-sort">
              <span className="sr-only">Filter by rating</span>
              <select
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                aria-label="Filter by rating"
              >
                <option value="all">All Ratings</option>
                <option value="4.5">4.5★ &amp; above</option>
                <option value="4.0">4.0★ &amp; above</option>
              </select>
            </label>

            <label className="discovery-sort">
              <span className="sr-only">Sort personal stylists</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort personal stylists"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="rating">Highest Rated</option>
                <option value="price-low">Lowest Price</option>
                <option value="price-high">Highest Price</option>
              </select>
            </label>
          </div>

          {hasActiveStylistFilters && (
            <div className="public-filter-summary">
              <span>
                Showing {filteredStylists.length}{" "}
                {filteredStylists.length === 1 ? "stylist" : "stylists"}
                {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ""}
              </span>
              <button
                type="button"
                className="public-filter-reset-btn"
                onClick={clearStylistFilters}
              >
                <RotateCcw size={13} /> Clear filters
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
              </button>
            </div>
          )}

<<<<<<< HEAD
        <section className="public-discovery-section public-how-it-works" aria-labelledby="public-how-it-works-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">A simple way to find your look</p>
              <h2 id="public-how-it-works-title">How Zorevi works</h2>
            </div>
            <Link to="/how-it-works" className="public-section-link">More about the experience <ArrowRight size={15} /></Link>
          </div>
          <div className="public-how-it-works__grid">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <article className="public-how-it-works__card" key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-discovery-section public-partner-slots" aria-labelledby="public-partner-slots-title">
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">Coming soon</p>
              <h2 id="public-partner-slots-title">Brand &amp; mall styling sessions</h2>
            </div>
          </div>
          <p className="public-section-subtitle">A preview of the partner offers we plan to list once venues and schedules are confirmed.</p>
          <div className="public-partner-slots__grid">
            {[
              { kind: 'Brand partner', title: 'Featured brand styling', details: 'Saturday & Sunday · 4:00–9:00 PM' },
              { kind: 'Mall partner', title: 'In-mall personal styling', details: 'Weekend sessions · Schedule to be confirmed' },
            ].map((slot) => (
              <article className="public-partner-slot" key={slot.kind}>
                <span className="public-partner-slot__badge">Partner slot preview</span>
                <p>{slot.kind}</p>
                <h3>{slot.title}</h3>
                <strong>{slot.details}</strong>
                <small>Placeholder only — no partner or appointment is confirmed yet.</small>
              </article>
            ))}
          </div>
        </section>

        <section className="public-discovery-section public-home__mall-section" aria-labelledby="public-malls-title">
=======
          {designerLoadError && (
            <div
              className="discovery-empty discovery-empty--compact"
              role="alert"
            >
              <p>Could not load live personal stylists: {designerLoadError}</p>
            </div>
          )}

          {loadingDesigners ? (
            <div className="public-designer-grid">
              {[0, 1, 2, 3].map((idx) => (
                <SkeletonCard key={idx} height={420} />
              ))}
            </div>
          ) : filteredStylists.length > 0 ? (
            <div className="public-designer-grid public-designer-grid--swipe">
              {filteredStylists.slice(0, 4).map((stylist) => (
                <PublicDesignerCard
                  key={stylist.id}
                  designer={stylist}
                  onBook={handleBook}
                />
              ))}
            </div>
          ) : (
            <div className="discovery-empty">
              <h3>No personal stylists match these filters</h3>
              <p>Try clearing your search or selecting another city.</p>
              <button
                type="button"
                className="zorevi-btn zorevi-btn--outline"
                onClick={() => {
                  clearStylistFilters();
                  setLocationFilter("all");
                }}
              >
                Show All Personal Stylists
              </button>
            </div>
          )}
        </RevealSection>

        {/* ============================================================
            3. DISCOVER SHOPPING DESTINATIONS
           ============================================================ */}
        <RevealSection
          as="section"
          id="shopping-destinations-section"
          className="public-discovery-section"
          aria-labelledby="public-destinations-title"
        >
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">EXPLORE TOP FASHION SPOTS</p>
              <h2 id="public-destinations-title">
                Discover Shopping Destinations
              </h2>
              <p className="public-section-subtitle">
                Find malls, brand stores and fashion hubs with personal stylist
                services, exclusive offers and more.
              </p>
            </div>
            <Link to="/explore/fashion-hubs" className="public-section-link">
              See all Destinations <ArrowRight size={15} />
            </Link>
          </div>

          {loadingHubs ? (
            <div className="public-dest-grid">
              {[0, 1, 2, 3].map((idx) => (
                <SkeletonCard key={idx} height={310} />
              ))}
            </div>
          ) : featuredHubs.length > 0 ? (
            <div className="public-dest-grid public-dest-grid--swipe">
              {featuredHubs.map((hub) => {
                const linkedOffer = offersByHub.get(hub.id);
                const brandCount = hub.fashionStores || hub.totalStores || 40;
                return (
<<<<<<< HEAD
                  <article className="public-mall-card" key={place.id}>
                    <a href={mapsUrl} className="public-mall-card__image-link" target="_blank" rel="noreferrer" aria-label={`Find ${place.name} in Hyderabad`}>
                      <img src={place.image} alt={place.imageAlt} loading="lazy" />
                      <span>{place.kind}</span>
                    </a>
                    <div className="public-mall-card__content">
                      <h3>{place.name}</h3>
                      <p><MapPin size={15} /> {place.location}</p>
                      <div className="public-mall-card__actions">
                        <Link className="zorevi-btn zorevi-btn--outline" to="/explore/designers">Explore personal stylists</Link>
                        <Link className="public-mall-card__map-link" to={place.viewTo}>{place.viewLabel} <ArrowUpRight size={14} /></Link>
=======
                  <article className="public-dest-card" key={hub.id}>
                    <Link
                      to={`/explore/fashion-hubs/${hub.id}`}
                      className="public-dest-card__media"
                    >
                      <ImageWithFallback
                        src={hub.image}
                        alt={`${hub.name} in ${hub.city}`}
                        fallbackType="mall"
                      />
                      {linkedOffer && (
                        <span className="public-dest-card__offer-pill">
                          <Tag size={12} />{" "}
                          {linkedOffer.discountLabel || "Exclusive Offer"}
                        </span>
                      )}
                    </Link>
                    <div className="public-dest-card__body">
                      <h3>
                        <Link to={`/explore/fashion-hubs/${hub.id}`}>
                          {hub.name}
                        </Link>
                      </h3>
                      <p className="public-dest-card__loc">
                        <MapPin size={13} /> {hub.address || hub.city}
                      </p>
                      <div className="public-dest-card__meta">
                        <span>
                          <UserCheck size={13} /> Personal Stylist
                        </span>
                        <span>&bull;</span>
                        <span>{brandCount}+ Brands</span>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
                      </div>
                      <Link
                        to={`/explore/fashion-hubs/${hub.id}`}
                        className="zorevi-btn zorevi-btn--outline public-dest-card__btn"
                      >
                        Explore Destination <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="discovery-empty discovery-empty--compact">
              <p>
                Browse verified shopping malls and fashion destinations in our
                directory.
              </p>
              <Link
                to="/explore/fashion-hubs"
                className="zorevi-btn zorevi-btn--outline"
              >
                Explore Destinations
              </Link>
            </div>
          )}
        </RevealSection>

        {/* ============================================================
            4. HOW ZOREVI WORKS — INTERACTIVE 4-STEP EXPERIENCE
           ============================================================ */}
        <RevealSection
          as="section"
          id="how-zorevi-works"
          className="public-discovery-section public-how-section"
          aria-labelledby="public-how-title"
          onMouseEnter={() => setIsStepsPaused(true)}
          onMouseLeave={() => setIsStepsPaused(false)}
        >
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">
                A SIMPLE, PERSONALIZED EXPERIENCE
              </p>
              <h2 id="public-how-title">How Zorevi Works</h2>
              <p className="public-section-subtitle">
                Your personalized shopping experience in four simple steps.
              </p>
            </div>
            <Link to="/how-it-works" className="public-section-link">
              Full walkthrough <ArrowRight size={15} />
            </Link>
          </div>

          <div className="public-how-cards-wrap">
            <div className="public-how-progress-track" aria-hidden="true">
              <div
                className="public-how-progress-fill"
                style={{
                  width: `${((activeStep + 1) / HOW_IT_WORKS_STEPS.length) * 100}%`,
                }}
              />
            </div>

            <div
              className="public-how-grid"
              role="tablist"
              aria-label="How Zorevi Works steps"
            >
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const isActive = idx === activeStep;
                const isCompleted = idx < activeStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`public-how-card ${isActive ? "is-active" : ""} ${isCompleted ? "is-completed" : ""}`}
                    onClick={() => {
                      setActiveStep(idx);
                      setIsStepsPaused(true);
                    }}
                  >
                    <div className="public-how-card__head">
                      <span className="public-how-card__num">{item.step}</span>
                      <h3>{item.title}</h3>
                    </div>
                    <div className="public-how-card__thumb">
                      <img src={item.image} alt={item.alt} loading="lazy" />
                    </div>
                    <p>{item.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="public-how-spotlight"
            role="tabpanel"
            aria-live="polite"
          >
            <div className="public-how-spotlight__visual">
              <img
                key={currentStepData.step}
                src={currentStepData.image}
                alt={currentStepData.alt}
                className="public-how-spotlight__img"
              />
            </div>
            <div className="public-how-spotlight__copy">
              <span className="public-how-spotlight__badge">
                Step 0{currentStepData.step} of 04
              </span>
              <h3>{currentStepData.title}</h3>
              <p>{currentStepData.description}</p>
              <p className="public-how-spotlight__highlight">
                <Sparkles size={15} /> {currentStepData.highlight}
              </p>
              <div className="public-how-spotlight__actions">
                <Link
                  to={currentStepData.ctaTo}
                  className="zorevi-btn zorevi-btn--md zorevi-btn--primary"
                >
                  {currentStepData.ctaLabel} <ArrowRight size={15} />
                </Link>
                <div className="public-how-spotlight__step-btns">
                  <button
                    type="button"
                    aria-label="Previous step"
                    onClick={() =>
                      setActiveStep(
                        (prev) =>
                          (prev - 1 + HOW_IT_WORKS_STEPS.length) %
                          HOW_IT_WORKS_STEPS.length,
                      )
                    }
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next step"
                    onClick={() =>
                      setActiveStep(
                        (prev) => (prev + 1) % HOW_IT_WORKS_STEPS.length,
                      )
                    }
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* ============================================================
            5. APPLY TO ZOREVI — BRAND & MALL PARTNER PROMOTIONS
           ============================================================ */}
        <RevealSection
          as="section"
          className="public-discovery-section public-partner-section"
          aria-labelledby="public-partners-title"
          onMouseEnter={() => setIsPromoPaused(true)}
          onMouseLeave={() => setIsPromoPaused(false)}
          onFocusCapture={() => setIsPromoPaused(true)}
          onBlurCapture={() => setIsPromoPaused(false)}
        >
          <div className="public-section-heading">
            <div>
              <p className="discovery-eyebrow">PARTNER WITH ZOREVI</p>
              <h2 id="public-partners-title">Apply to Zorevi</h2>
              <p className="public-section-subtitle">
                Bring more customers to your store or mall with personal stylist
                services, exclusive offers and greater visibility on Zorevi.
              </p>
            </div>
            <div className="public-partner-heading-actions">
              {offers.length > 0 && !autoMotionDisabled && (
                <button
                  type="button"
                  className="public-promo-play-btn"
                  onClick={() => setIsPromoManualPaused((prev) => !prev)}
                  aria-label={
                    isPromoManualPaused
                      ? "Resume partner stream"
                      : "Pause partner stream"
                  }
                >
                  {isPromoManualPaused ? (
                    <Play size={13} />
                  ) : (
                    <Pause size={13} />
                  )}
                  <span>
                    {isPromoManualPaused
                      ? "Auto-Scroll Paused"
                      : "Auto-Scrolling Live"}
                  </span>
                </button>
              )}
              <Link
                to="/partners"
                className="zorevi-btn zorevi-btn--primary public-partner-cta"
              >
                Become a Partner <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {loadingOffers ? (
            <div className="public-promo-grid">
              {[0, 1, 2, 3].map((idx) => (
                <SkeletonCard key={idx} height={240} />
              ))}
            </div>
<<<<<<< HEAD
          ) : (
            <>
              <p className="public-testimonial-note">Illustrative sample testimonials, not real customer reviews. Verified customer stories will replace these once available.</p>
              <div className="public-testimonial-grid">
                {SAMPLE_TESTIMONIALS.map((review) => (
                  <article className="public-testimonial-card" key={review.id}>
                    <div aria-label={`${review.rating} out of 5 stars`} className="public-testimonial-card__stars">
                      {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={16} fill="#F59E0B" color="#F59E0B" />)}
                    </div>
                    <p>&ldquo;{review.comment}&rdquo;</p>
                    <strong>{review.customerName}</strong>
                    <span>Illustrative sample</span>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
=======
          ) : offers.length > 0 ? (
            <div className="public-promo-carousel-wrap">
              <button
                type="button"
                className="public-promo-nav prev"
                onClick={() => scrollPromoTrack(-1)}
                aria-label="Previous partner offers"
              >
                <ChevronLeft size={18} />
              </button>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

              <div className="public-promo-track" ref={promoTrackRef}>
                {loopedOffers.map((offer, idx) => {
                  const linkedHub = offer.hubId
                    ? hubsById.get(offer.hubId)
                    : null;
                  const mallImage =
                    linkedHub?.image || "/assets/images/partner-hero-mall.jpg";
                  const activeMode = promoMediaMode[offer.id] || "brand";
                  const showingMall = activeMode === "mall";
                  const activeImage = showingMall ? mallImage : offer.imagePath;
                  const activeAlt = showingMall
                    ? `${offer.hubName || "Partner Shopping Mall"} featuring ${offer.partnerName}`
                    : `${offer.partnerName} styling look at ${offer.hubName || offer.city}`;

                  return (
                    <article
                      className="public-promo-card"
                      key={`${offer.id}-${idx}`}
                      onMouseEnter={() => {
                        if (!promoMediaMode[offer.id])
                          toggleOfferMediaMode(offer.id, "mall");
                      }}
                      onMouseLeave={() => {
                        setPromoMediaMode((prev) => ({
                          ...prev,
                          [offer.id]: "brand",
                        }));
                      }}
                    >
                      <div className="public-promo-card__content">
                        <div className="public-promo-card__top">
                          <span className="public-promo-card__brand">
                            {offer.brandLogoText || offer.partnerName}
                          </span>
                          {offer.hubName && (
                            <Link
                              to={
                                offer.hubId
                                  ? `/explore/fashion-hubs/${offer.hubId}`
                                  : "/explore/fashion-hubs"
                              }
                              className="public-promo-card__mall-chip"
                            >
                              <Building2 size={11} /> {offer.hubName}
                            </Link>
                          )}
                        </div>
                        <p className="public-promo-card__avail">
                          {offer.stylistAvailable
                            ? "Personal Stylist Available"
                            : offer.hubName || offer.city}
                        </p>
                        {offer.stylistTimings && (
                          <p className="public-promo-card__time">
                            <Clock size={12} /> {offer.stylistTimings}
                          </p>
                        )}
                        <button
                          type="button"
                          className="public-promo-card__offer-pill"
                          onClick={() => setSelectedOffer(offer)}
                        >
                          <strong>
                            {offer.discountLabel || offer.offerHeadline}
                          </strong>
                          <span>
                            {offer.freeStylistSession
                              ? "+ Free Styling Session"
                              : "with Stylist Session"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="public-promo-card__view-btn"
                          onClick={() => setSelectedOffer(offer)}
                        >
                          View Offer <ArrowRight size={13} />
                        </button>
                      </div>

                      <div className="public-promo-card__media">
                        <ImageWithFallback
                          key={`${offer.id}-${activeMode}`}
                          src={activeImage}
                          alt={activeAlt}
                          fallbackType={showingMall ? "mall" : "designer"}
                        />
                        <div
                          className="public-promo-card__media-switch"
                          role="group"
                          aria-label={`Switch ${offer.partnerName} photo`}
                        >
                          <button
                            type="button"
                            className={!showingMall ? "is-active" : ""}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleOfferMediaMode(offer.id, "brand");
                            }}
                          >
                            Brand
                          </button>
                          <button
                            type="button"
                            className={showingMall ? "is-active" : ""}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleOfferMediaMode(offer.id, "mall");
                            }}
                          >
                            Mall
                          </button>
                        </div>
                        <span className="public-promo-card__media-caption">
                          {showingMall
                            ? offer.hubName || offer.city
                            : offer.partnerName}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                type="button"
                className="public-promo-nav next"
                onClick={() => scrollPromoTrack(1)}
                aria-label="Next partner offers"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          ) : (
            <div className="discovery-empty discovery-empty--compact">
              <p>
                Active partner promotions from malls and fashion brands appear
                here. Want to feature your store?
              </p>
              <Link to="/partners" className="zorevi-btn zorevi-btn--outline">
                Become a Partner
              </Link>
            </div>
          )}

          <div
            className="public-trust-strip"
            aria-label="Zorevi Marketplace Highlights"
          >
            {TRUST_PILLARS.map(({ icon: Icon, label }) => (
              <div className="public-trust-item" key={label}>
                <span className="public-trust-item__icon">
                  <Icon size={18} />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </RevealSection>
      </div>

      {/* ============================================================
          6. HAPPY CUSTOMERS — GLASSMORPHIC TESTIMONIAL EXPERIENCE
         ============================================================ */}
      <HappyCustomersSection variant="landing" liveReviews={websiteReviews} />

      <div className="public-home__inner">
        <RevealSection
          as="section"
          className="public-designer-invitation"
          aria-labelledby="stylist-invitation-title"
        >
          <div className="public-designer-invitation__mark" aria-hidden="true">
            <Award size={26} />
          </div>
          <div>
<<<<<<< HEAD
            <p className="discovery-eyebrow">For personal stylists</p>
            <h2 id="designer-invitation-title">Make room for your next creative chapter.</h2>
            <p>Build a profile, showcase your work and connect with customers looking for a personal style partner.</p>
          </div>
          <div className="public-designer-invitation__actions">
            <Link to="/for-designers" className="zorevi-btn zorevi-btn--outline">Learn about Zorevi</Link>
            <Link to="/designer/apply" className="zorevi-btn zorevi-btn--primary">Apply to join Zorevi <ArrowRight size={16} /></Link>
            <Link to="/designer/login" className="public-section-link">Personal stylist sign in</Link>
=======
            <p className="discovery-eyebrow">FOR PERSONAL STYLISTS</p>
            <h2 id="stylist-invitation-title">
              Turn your fashion expertise into personal shopping experiences.
            </h2>
            <p>
              Create your verified personal stylist profile, manage mall
              availability, and connect with shoppers seeking tailored style
              guidance.
            </p>
          </div>
          <div className="public-designer-invitation__actions">
            <button
              type="button"
              className="zorevi-btn zorevi-btn--outline public-designer-invitation__program-toggle"
              aria-expanded={isStylistProgramOpen}
              aria-controls="stylist-program-highlights"
              onClick={() => setIsStylistProgramOpen((isOpen) => !isOpen)}
            >
              Explore Stylist Program
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            <Link
              to="/designer/apply"
              className="zorevi-btn zorevi-btn--primary"
            >
              Apply as Personal Stylist <ArrowRight size={16} />
            </Link>
            <Link to="/designer/login" className="public-section-link">
              Stylist sign in
            </Link>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          </div>
          {isStylistProgramOpen && (
            <div
              className="public-designer-invitation__highlights"
              id="stylist-program-highlights"
              role="region"
              aria-label="Stylist program highlights"
            >
              <div>
                <UserCheck size={19} aria-hidden="true" />
                <span>
                  <strong>Build your profile</strong>
                  <small>Showcase your specialties, experience, and pricing.</small>
                </span>
              </div>
              <div>
                <MapPin size={19} aria-hidden="true" />
                <span>
                  <strong>Choose where you meet</strong>
                  <small>Add malls, partner stores, or your studio.</small>
                </span>
              </div>
              <div>
                <Calendar size={19} aria-hidden="true" />
                <span>
                  <strong>Manage your sessions</strong>
                  <small>Set availability and respond to booking requests.</small>
                </span>
              </div>
              <Link to="/for-personal-stylists" className="public-section-link">
                See full program details <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </RevealSection>
      </div>

      {bookingOpen && (
        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialDesigner={bookingDesigner}
        />
      )}

      <OfferDetailsModal
        offer={selectedOffer}
        isOpen={Boolean(selectedOffer)}
        onClose={() => setSelectedOffer(null)}
      />
    </main>
  );
}
