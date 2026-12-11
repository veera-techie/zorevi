const HUB_IMAGE_BY_ID = {
  'mall-001': '/assets/images/customer-dashboard-mall-interior.jpg',
  'mall-002': '/assets/images/customer-dashboard-mall-india.jpg',
  'mall-003': '/assets/images/customer-dashboard-mall-bengaluru.jpg',
  'mall-004': '/assets/images/customer-dashboard-mall-shopping.jpg',
  'mall-005': '/assets/images/customer-dashboard-mall-galleria.jpg',
  'mall-006': '/assets/images/customer-dashboard-mall-sarath.jpg',
  'hub-001': '/assets/images/customer-dashboard-mall-sarath.jpg',
  'hub-002': '/assets/images/customer-dashboard-mall-bengaluru.jpg',
  'hub-003': '/assets/images/customer-dashboard-mall-india.jpg',
  'hub-004': '/assets/images/customer-dashboard-mall-galleria.jpg',
  'hub-005': '/assets/images/customer-dashboard-mall-interior.jpg',
};

const HUB_IMAGE_BY_NAME = [
  [/sarath/i, '/assets/images/customer-dashboard-mall-sarath.jpg'],
  [/galleria/i, '/assets/images/customer-dashboard-mall-galleria.jpg'],
  [/inorbit/i, '/assets/images/customer-dashboard-mall-bengaluru.jpg'],
  [/forum|sujana/i, '/assets/images/customer-dashboard-mall-india.jpg'],
  [/nexus/i, '/assets/images/customer-dashboard-mall-shopping.jpg'],
  [/lakeside/i, '/assets/images/customer-dashboard-mall-interior.jpg'],
];

const PLACEHOLDER_HUB_IMAGE_RE = /(?:mall-illustrative|\/images\/mall-|entire_banner_card)/i;

/**
 * Resolves a consistent, unique shopping mall image for a given fashion hub
 * so outside cards and inside mall detail pages always show the same photo.
 */
export function resolveFashionHubImage(hub) {
  if (!hub) return '/assets/images/mall-illustrative-02.jpg';

  const rawImage = typeof hub.image === 'string'
    ? hub.image.trim()
    : (typeof hub.imagePath === 'string' ? hub.imagePath.trim() : '');

  if (rawImage && !PLACEHOLDER_HUB_IMAGE_RE.test(rawImage)) {
    return rawImage;
  }

  const normalizedId = String(hub.id || '').trim().toLowerCase();
  if (normalizedId && HUB_IMAGE_BY_ID[normalizedId]) {
    return HUB_IMAGE_BY_ID[normalizedId];
  }

  const label = `${hub.name || ''} ${rawImage}`;
  for (const [pattern, mappedImage] of HUB_IMAGE_BY_NAME) {
    if (pattern.test(label)) {
      return mappedImage;
    }
  }

  return '/assets/images/mall-illustrative-02.jpg';
}
