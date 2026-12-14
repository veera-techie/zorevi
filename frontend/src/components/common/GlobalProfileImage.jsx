import { useEffect, useState } from 'react';
import {
  getProfileImage,
  seedProfileImageUrl,
  subscribeToProfileImageUpdates,
} from '../../services/profileImageService';

export default function GlobalProfileImage({
  userId,
  fallbackImage = '/images/customer-praveen.png',
  srcHint = null,
  alt = '',
  className = '',
  style = {},
  ...imageProps
}) {
  const [imageUrl, setImageUrl] = useState(srcHint || fallbackImage);
  const [status, setStatus] = useState(userId ? 'loading' : 'fallback');

  useEffect(() => {
    let active = true;
    if (userId && srcHint) {
      seedProfileImageUrl(userId, srcHint);
    }

    const applyResolved = (url) => {
      if (!active) return;
      if (url) {
        setImageUrl(url);
        setStatus('loaded');
      } else {
        setImageUrl(fallbackImage);
        setStatus('fallback');
      }
    };

    const load = async (forceRefresh = false) => {
      if (!userId) {
        applyResolved(null);
        return;
      }
      setStatus((prev) => (prev === 'loaded' ? 'loaded' : 'loading'));
      try {
        const image = await getProfileImage(userId, { forceRefresh });
        applyResolved(image?.url || null);
      } catch (error) {
        if (!active) return;
        console.error(`Could not load the profile image for user ${userId}.`, error);
        setImageUrl(fallbackImage);
        setStatus('error');
      }
    };

    load(false);

    const unsubscribe = userId
      ? subscribeToProfileImageUpdates(userId, (updatedUrl) => {
        if (updatedUrl === null) {
          applyResolved(null);
        } else if (typeof updatedUrl === 'string' && updatedUrl.length > 0) {
          applyResolved(updatedUrl);
        } else {
          load(true);
        }
      })
      : () => {};

    return () => {
      active = false;
      unsubscribe();
    };
  }, [fallbackImage, srcHint, userId]);

  return (
    <img
      {...imageProps}
      src={imageUrl || fallbackImage}
      alt={alt}
      className={className}
      style={style}
      data-profile-image-state={status}
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== fallbackImage) {
          event.currentTarget.src = fallbackImage;
          setStatus('error');
        }
      }}
    />
  );
}
