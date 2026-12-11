import ImageWithFallback from '../common/ImageWithFallback';

export default function CustomerPortrait({
  src,
  alt,
  shape = 'oval',
  size = 'featured',
  className = '',
  eager = false,
}) {
  return (
    <div
      className={`zorevi-hc-portrait zorevi-hc-portrait--${shape} zorevi-hc-portrait--${size} ${className}`.trim()}
    >
      <div className="zorevi-hc-portrait__halo" aria-hidden="true" />
      <div className="zorevi-hc-portrait__frame">
        <ImageWithFallback
          src={src}
          alt={alt}
          fallbackType="designer"
          className="zorevi-hc-portrait__img"
          loading={eager ? 'eager' : 'lazy'}
        />
      </div>
    </div>
  );
}
