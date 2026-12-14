import GlobalProfileImage from '../common/GlobalProfileImage';

export default function CustomerPortrait({
  userId = null,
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
        <GlobalProfileImage
          userId={userId}
          srcHint={src}
          fallbackImage={src}
          alt={alt}
          className="zorevi-hc-portrait__img"
          loading={eager ? 'eager' : 'lazy'}
        />
      </div>
    </div>
  );
}
