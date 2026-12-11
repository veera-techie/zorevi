import apiClient from './apiClient';
import { resolveStylistImage } from '../utils/stylistImage';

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

  return {
    id: designer.id,
    designerCode: designer.designerCode,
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
  if (!Array.isArray(data)) throw new Error('The designer directory returned an invalid response.');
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
