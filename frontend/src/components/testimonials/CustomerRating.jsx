import { Star } from 'lucide-react';

export default function CustomerRating({ rating = 5, inView = true, size = 15, className = '' }) {
  const clamped = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

  return (
    <div
      className={`zorevi-hc-rating ${inView ? 'is-in-view' : ''} ${className}`.trim()}
      aria-label={`${clamped} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starIdx) => {
        const filled = starIdx <= clamped;
        return (
          <span
            key={starIdx}
            className="zorevi-hc-rating__star"
            style={{ '--star-idx': starIdx - 1 }}
            aria-hidden="true"
          >
            <Star
              size={size}
              fill={filled ? '#C9963B' : 'none'}
              color={filled ? '#C9963B' : '#D8C7EE'}
              strokeWidth={1.9}
            />
          </span>
        );
      })}
    </div>
  );
}
