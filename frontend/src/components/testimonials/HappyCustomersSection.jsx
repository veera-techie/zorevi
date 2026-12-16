import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { buildCustomerStories } from '../../data/happyCustomersData';
import CustomerStory from './CustomerStory';
import CustomerStoryCarousel from './CustomerStoryCarousel';
import GlassReviewCard from './GlassReviewCard';
import './HappyCustomersSection.css';

export default function HappyCustomersSection({
  variant = 'landing',
  liveReviews: externalReviews = null,
}) {
  const [fetchedReviews, setFetchedReviews] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [inView, setInView] = useState(false);

  const sectionRef = useRef(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const switchTimerRef = useRef(null);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (externalReviews !== null) return undefined;
    let active = true;
    apiClient
      .get('/public/website-reviews')
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setFetchedReviews(data);
        }
      })
      .catch(() => {
        if (active) setFetchedReviews([]);
      });
    return () => {
      active = false;
    };
  }, [externalReviews]);

  const effectiveReviews = externalReviews !== null ? externalReviews : fetchedReviews;
  const stories = useMemo(() => buildCustomerStories(effectiveReviews), [effectiveReviews]);
  const hasAnyDemo = useMemo(() => stories.some((story) => story.isDemo), [stories]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const goToStory = useCallback(
    (nextIdx) => {
      if (!stories.length) return;
      const bounded = ((nextIdx % stories.length) + stories.length) % stories.length;
      if (bounded === activeIndex) return;

      if (!prefersReducedMotion) {
        setIsSwitching(true);
        if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
        switchTimerRef.current = window.setTimeout(() => {
          setActiveIndex(bounded);
          setIsSwitching(false);
        }, 170);
      } else {
        setActiveIndex(bounded);
      }
    },
    [stories.length, activeIndex, prefersReducedMotion],
  );

  useEffect(() => () => {
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion || !inView || stories.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % stories.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, inView, stories.length]);

  const handlePrev = () => {
    setIsPaused(true);
    goToStory(activeIndex - 1);
  };

  const handleNext = () => {
    setIsPaused(true);
    goToStory(activeIndex + 1);
  };

  const handlePointerMove = (e) => {
    if (prefersReducedMotion || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    sectionRef.current.style.setProperty('--hc-lx', `${(nx * 100).toFixed(1)}%`);
    sectionRef.current.style.setProperty('--hc-ly', `${(ny * 100).toFixed(1)}%`);
    sectionRef.current.style.setProperty('--hc-px', ((nx - 0.5) * 2).toFixed(3));
    sectionRef.current.style.setProperty('--hc-py', ((ny - 0.5) * 2).toFixed(3));
  };

  const handlePointerLeave = () => {
    if (!sectionRef.current) return;
    sectionRef.current.style.setProperty('--hc-px', '0');
    sectionRef.current.style.setProperty('--hc-py', '0');
  };

  const handleTouchStart = (e) => {
    const touch = e.touches && e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    const touch = e.changedTouches && e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  const activeStory = stories[activeIndex] || stories[0];
  const secondaryStories = stories
    .map((story, idx) => ({ story, originalIndex: idx }))
    .filter(({ originalIndex }) => originalIndex !== activeIndex);

  const isCustomerVariant = variant === 'customer';

  return (
    <section
      ref={sectionRef}
      id="happy-customers-section"
      aria-labelledby="happy-customers-title"
      className={`zorevi-hc-section ${isCustomerVariant ? 'zorevi-hc-section--customer' : 'zorevi-hc-section--landing'} ${inView ? 'is-in-view' : ''}`}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onMouseEnter={() => setIsPaused(true)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
    >
      {/* Ambient Lavender Glassmorphism Backdrop */}
      <div className="zorevi-hc-bg" aria-hidden="true">
        <div className="zorevi-hc-cursor-light" />
        <span className="zorevi-hc-orb zorevi-hc-orb--1" />
        <span className="zorevi-hc-orb zorevi-hc-orb--2" />
        <span className="zorevi-hc-orb zorevi-hc-orb--3" />
        <span className="zorevi-hc-ribbon zorevi-hc-ribbon--1" />
        <span className="zorevi-hc-ribbon zorevi-hc-ribbon--2" />
        <span className="zorevi-hc-pearl zorevi-hc-pearl--1" />
        <span className="zorevi-hc-pearl zorevi-hc-pearl--2" />
        <span className="zorevi-hc-pearl zorevi-hc-pearl--3" />
        <Sparkles className="zorevi-hc-bg-star zorevi-hc-bg-star--1" size={16} />
        <Sparkles className="zorevi-hc-bg-star zorevi-hc-bg-star--2" size={13} />
        <Sparkles className="zorevi-hc-bg-star zorevi-hc-bg-star--3" size={14} />
      </div>

      <div className="zorevi-hc-container">
        <header className="zorevi-hc-header">
          <div className="zorevi-hc-header__eyebrows">
            <span className="zorevi-hc-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>CLIENT STORIES</span>
            </span>
            {hasAnyDemo && (
              <span className="zorevi-hc-sample-note" title="Illustrative sample stories until genuine customer reviews are published">
                Demo Stories Preview
              </span>
            )}
          </div>

          <h2 id="happy-customers-title" className="zorevi-hc-heading">
            Happy Customers,{' '}
            <span className="zorevi-hc-heading__accent">Beautiful Experiences.</span>
          </h2>

          <p className="zorevi-hc-subtitle">
            Every shopping experience has a story. Discover how Zorevi helps people find their perfect style.
          </p>

          <div className="zorevi-hc-filigree" aria-hidden="true">
            <span className="zorevi-hc-filigree__line" />
            <Sparkles size={12} />
            <span className="zorevi-hc-filigree__line" />
          </div>
        </header>

        <div className="zorevi-hc-stage">
          <div className="zorevi-hc-stage__spotlight">
            <CustomerStory
              story={activeStory}
              inView={inView}
              isTransitioning={isSwitching}
            />

            <CustomerStoryCarousel
              stories={stories}
              activeIndex={activeIndex}
              onPrev={handlePrev}
              onNext={handleNext}
              onSelect={(idx) => {
                setIsPaused(true);
                goToStory(idx);
              }}
            />
          </div>

          <div className="zorevi-hc-stage__orbit" aria-label="More customer stories">
            {secondaryStories.map(({ story, originalIndex }, idx) => (
              <GlassReviewCard
                key={story.id}
                story={story}
                index={originalIndex}
                isActive={originalIndex === activeIndex}
                slotClass={`zorevi-hc-orbit-slot--${idx + 1}`}
                inView={inView}
                onSelect={(chosenIdx) => {
                  setIsPaused(true);
                  goToStory(chosenIdx);
                }}
              />
            ))}
          </div>
        </div>

        {isCustomerVariant && (
          <div className="zorevi-hc-customer-cta">
            <p>Want your next styling experience featured here?</p>
            <div className="zorevi-hc-customer-cta__links">
              <Link to="/customer/personal-stylists" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm">
                <span>Book a Stylist</span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/customer/reviews" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">
                <span>Share Your Review</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
