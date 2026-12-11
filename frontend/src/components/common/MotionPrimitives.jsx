import { useEffect, useRef, useState } from 'react';
import './animations.css';

export function RevealSection({ children, className = '', delay = 0, as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`z-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function SkeletonCard({ height = 340 }) {
  return (
    <div className="z-skeleton-card" style={{ minHeight: height }} aria-hidden="true">
      <div className="z-skeleton-media" />
      <div className="z-skeleton-body">
        <div className="z-skeleton-line is-lg" />
        <div className="z-skeleton-line is-md" />
        <div className="z-skeleton-line is-sm" />
      </div>
    </div>
  );
}
