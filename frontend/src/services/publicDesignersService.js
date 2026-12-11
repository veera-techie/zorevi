import apiClient from './apiClient';
import { resolveStylistImage } from '../utils/stylistImage';

export function mapPublicDesigner(designer) {
  const city = designer.city || '';
  const experience = designer.experience || '';
<<<<<<< HEAD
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
=======
  const durationMinutes = Number(designer.sessionDurationMinutes || 120);
  const hours = Math.round((durationMinutes / 60) * 10) / 10;
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8

  return {
    id: designer.id,
    designerCode: designer.designerCode,
    name: designer.name,
<<<<<<< HEAD
    title: designer.title || 'Personal Stylist',
=======
    title: designer.title || 'Personal Fashion Stylist',
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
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
    rating: Number(designer.averageRating || 0),
    reviewCount: Number(designer.reviewCount || 0),
    isVerified: true,
    isLive: true,
  };
}

export async function fetchPublicDesigners(city) {
  const { data } = await apiClient.get(`/catalog/designers?city=${encodeURIComponent(city || '')}`);
  if (!Array.isArray(data)) throw new Error('The personal stylist directory returned an invalid response.');
  return data.map(mapPublicDesigner);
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
