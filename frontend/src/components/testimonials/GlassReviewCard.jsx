import { MapPin, Quote } from 'lucide-react';
import CustomerPortrait from './CustomerPortrait';
import CustomerRating from './CustomerRating';

export default function GlassReviewCard({
  story,
  isActive = false,
  onSelect,
  index = 0,
  slotClass = '',
  inView = true,
}) {
  if (!story) return null;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(index)}
      aria-pressed={isActive}
      style={{ '--hc-card-idx': index }}
      className={`zorevi-hc-glass-card ${slotClass} ${isActive ? 'is-active' : ''}`.trim()}
    >
      <div className="zorevi-hc-glass-card__head">
        <CustomerPortrait
          userId={story.userId}
          src={story.image}
          alt={story.alt}
          shape={story.shape || 'circle'}
          size="mini"
        />
        <div className="zorevi-hc-glass-card__meta">
          <span className="zorevi-hc-glass-card__occasion">{story.occasion}</span>
          <strong>{story.name}</strong>
          <span className="zorevi-hc-glass-card__loc">
            <MapPin size={11} aria-hidden="true" /> {story.city}
          </span>
        </div>
        <span className="zorevi-hc-glass-card__quote-mark" aria-hidden="true">
          <Quote size={13} />
        </span>
      </div>

      <p className="zorevi-hc-glass-card__snippet">&ldquo;{story.review}&rdquo;</p>

      <div className="zorevi-hc-glass-card__foot">
        <CustomerRating rating={story.rating} inView={inView} size={12} />
        {story.isDemo && <span className="zorevi-hc-demo-pill">Sample Story</span>}
      </div>
    </button>
  );
}
