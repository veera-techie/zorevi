import CustomerPortrait from './CustomerPortrait';
import FloatingReviewBubble from './FloatingReviewBubble';

export default function CustomerStory({
  story,
  inView = true,
  isTransitioning = false,
}) {
  if (!story) return null;

  return (
    <div className={`zorevi-hc-spotlight ${isTransitioning ? 'is-switching' : ''}`}>
      <div className="zorevi-hc-spotlight__portrait-wrap">
        <span className="zorevi-hc-spotlight__glow" aria-hidden="true" />
        <CustomerPortrait
          userId={story.userId}
          src={story.image}
          alt={story.alt}
          shape={story.shape || 'oval'}
          size="featured"
          eager
        />
      </div>

      <div className="zorevi-hc-spotlight__bubble-wrap">
        <FloatingReviewBubble
          story={story}
          inView={inView}
          isTransitioning={isTransitioning}
        />
      </div>
    </div>
  );
}
