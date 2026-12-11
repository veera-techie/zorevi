import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function CustomerStoryCarousel({
  stories = [],
  activeIndex = 0,
  onPrev,
  onNext,
  onSelect,
}) {
  const total = stories.length;
  if (total <= 1) return null;

  return (
    <div className="zorevi-hc-carousel-controls" role="region" aria-label="Customer story navigation">
      <button
        type="button"
        className="zorevi-hc-nav-btn"
        onClick={onPrev}
        aria-label="Previous customer story"
      >
        <ChevronLeft size={18} />
      </button>

      <div className="zorevi-hc-dots" role="tablist" aria-label="Select customer story">
        {stories.map((story, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={story.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Story from ${story.name}, ${story.city}`}
              className={`zorevi-hc-dot ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelect?.(idx)}
            />
          );
        })}
      </div>

      <button
        type="button"
        className="zorevi-hc-nav-btn"
        onClick={onNext}
        aria-label="Next customer story"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
