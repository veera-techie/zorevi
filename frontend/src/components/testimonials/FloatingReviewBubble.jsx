import { MapPin, Quote } from 'lucide-react';
import CustomerRating from './CustomerRating';

export default function FloatingReviewBubble({ story, inView = true, isTransitioning = false }) {
  if (!story) return null;

  return (
    <article
      className={`zorevi-hc-bubble ${isTransitioning ? 'is-switching' : ''}`}
      aria-live="polite"
    >
      <div className="zorevi-hc-bubble__top">
        <span className="zorevi-hc-quote-badge" aria-hidden="true">
          <Quote size={16} strokeWidth={2.1} />
        </span>
        <span className="zorevi-hc-occasion-pill">{story.occasion}</span>
      </div>

      <blockquote className="zorevi-hc-bubble__quote">
        &ldquo;{story.review}&rdquo;
      </blockquote>

      <div className="zorevi-hc-bubble__footer">
        <div className="zorevi-hc-bubble__author">
          <strong>{story.name}</strong>
          <span>
            <MapPin size={12} aria-hidden="true" />
            {story.city}
          </span>
        </div>

        <div className="zorevi-hc-bubble__rating-wrap">
          <CustomerRating rating={story.rating} inView={inView} size={15} />
          {story.isDemo && <span className="zorevi-hc-demo-tag">Sample Story</span>}
        </div>
      </div>
    </article>
  );
}
