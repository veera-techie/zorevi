import apiClient from './apiClient';
import { resolveStylistImage } from '../utils/stylistImage';

const CACHE_KEY_PREFIX = 'zorevi:public-designers:';
const memoryCache = new Map();
const inFlightRequests = new Map();

function normalizeCityKey(city) {
  return String(city || '').trim().toLowerCase() || '__all__';
}

export function getCachedPublicDesigners(city) {
  const key = normalizeCityKey(city);
  if (memoryCache.has(key)) {
    return memoryCache.get(key);
  }
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_KEY_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function setCachedPublicDesigners(city, results) {
  const key = normalizeCityKey(city);
  memoryCache.set(key, results);
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(`${CACHE_KEY_PREFIX}${key}`, JSON.stringify(results));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function mapPublicDesigner(designer) {
  const city = designer.city || '';
  const experience = designer.experience || '';
  const specializations = Array.isArray(designer.specializations) ? designer.specializations : [];
  const rawImage = designer.profileImagePath || '';
  const image = resolveStylistImage({
    id: designer.id,
    name: designer.name,
    title: designer.title || 'Personal Stylist',
    specializations,
    image: rawImage,
    avatar: rawImage,
  });
  const durationMinutes = Number(designer.sessionDurationMinutes || 120);
  const hours = Math.round((durationMinutes / 60) * 10) / 10;
  const ratingValue = Number(designer.averageRating || 0);

  return {
    id: designer.id,
    designerCode: designer.personalStylistCode || designer.designerCode,
    name: designer.name,
    title: designer.title || 'Personal Stylist',
    city,
    location: city,
    locality: '',
    area: '',
    experience,
    yearsExperience: Number.parseInt(experience, 10) || 0,
    bio: designer.bio || '',
    specializations,
    startingPrice: Number(designer.startingPrice || 0),
    sessionDurationMinutes: durationMinutes,
    sessionDurationLabel: durationMinutes >= 60 ? `${hours} ${hours === 1 ? 'Hour' : 'Hours'}` : `${durationMinutes} Mins`,
    meetingLocations: Array.isArray(designer.meetingLocations) && designer.meetingLocations.length
      ? designer.meetingLocations
      : ['Shopping Malls', 'Partner Brand Stores'],
    available: designer.available !== false,
    avatar: image,
    image,
    socialAccounts: designer.socialAccounts || {},
    rating: Number.isFinite(ratingValue) ? Math.round(ratingValue * 10) / 10 : 0,
    reviewCount: Number(designer.reviewCount || 0),
    isVerified: true,
    isLive: true,
  };
}

export async function fetchPublicDesigners(city) {
  const key = normalizeCityKey(city);
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const request = apiClient.get(`/catalog/personal-stylists?city=${encodeURIComponent(city || '')}`)
    .then(({ data }) => {
      if (!Array.isArray(data)) throw new Error('The personal stylist directory returned an invalid response.');
      const mapped = data.map(mapPublicDesigner);
      setCachedPublicDesigners(city, mapped);
      return mapped;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, request);
  return request;
}

export function mergeWithDemoDesigners(liveDesigners, demoDesigners) {
  const liveNames = new Set(liveDesigners.map((designer) => String(designer.name || '').trim().toLowerCase()));
  return [
    ...liveDesigners,
    ...demoDesigners.filter((designer) => (
      !liveNames.has(String(designer.name || '').trim().toLowerCase())
      && !liveDesigners.some((liveDesigner) => liveDesigner.id === designer.id)
    )),
  ];
}
