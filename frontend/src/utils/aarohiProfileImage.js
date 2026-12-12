export const AAROHI_PROFILE_IMAGE = '/images/aarohi-portrait.png';
export const DESIGNER_PROFILE_PHOTO_UPDATED_EVENT = 'zorevi:designer-profile-photo-updated';

const PROFILE_PHOTO_KEY = 'zorevi-designer-profile-photo';
const PROFILE_PHOTO_MIGRATION_KEY = 'zorevi-aarohi-original-photo-migrated-v1';
const PREVIOUS_DEFAULT_PHOTOS = new Set([
  '/images/designer-aarohi.jpg',
  '/images/aarohi-portrait-hd.jpg',
  '/images/aarohi-avatar.png',
]);

const DEMO_DESIGNER_EMAILS = new Set([
  'aarohi@zorevi.in', 'rohan.verma@zorevi.in', 'sana.khurana@zorevi.in',
  'arjun.desai@zorevi.in', 'diya.sharma@zorevi.in', 'ananya.rao@zorevi.in',
  'kabir.malhotra@zorevi.in', 'meera.iyer@zorevi.in', 'priya.nair@zorevi.in',
  'dev.shah@zorevi.in', 'aisha.khan@zorevi.in', 'vikram.rao@zorevi.in',
]);

export function isDemoDesignerAccount(email) {
  return DEMO_DESIGNER_EMAILS.has(String(email || '').trim().toLowerCase());
}

export function loadCustomDesignerProfileImage(userId) {
  if (!userId) return null;
  try {
    const photo = localStorage.getItem(`zorevi-designer-profile-photo:${userId}`);
    if (photo && photo !== AAROHI_PROFILE_IMAGE && !PREVIOUS_DEFAULT_PHOTOS.has(photo)) return photo;
  } catch { /* The profile remains usable without a local photo. */ }
  return null;
}

export function saveDesignerProfileImage(userId, photo) {
  if (!userId) return false;
  try {
    localStorage.setItem(`zorevi-designer-profile-photo:${userId}`, photo);
    return true;
  } catch {
    return false;
  }
}

export function loadAarohiProfileImage() {
  try {
    const savedPhoto = localStorage.getItem(PROFILE_PHOTO_KEY);
    const alreadyMigrated = localStorage.getItem(PROFILE_PHOTO_MIGRATION_KEY) === 'true';

    if (!alreadyMigrated) {
      localStorage.setItem(PROFILE_PHOTO_KEY, AAROHI_PROFILE_IMAGE);
      localStorage.setItem(PROFILE_PHOTO_MIGRATION_KEY, 'true');
      return AAROHI_PROFILE_IMAGE;
    }

    if (savedPhoto && !PREVIOUS_DEFAULT_PHOTOS.has(savedPhoto)) return savedPhoto;

    localStorage.setItem(PROFILE_PHOTO_KEY, AAROHI_PROFILE_IMAGE);
  } catch { /* Use the original bundled profile photo when storage is unavailable. */ }

  return AAROHI_PROFILE_IMAGE;
}
