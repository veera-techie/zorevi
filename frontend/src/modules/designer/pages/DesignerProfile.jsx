import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, CheckCircle2, Award, Sparkles, MapPin, Save, Plus, Camera, Pencil, Upload, Eye, Trash2 } from 'lucide-react';
import { mockMalls } from '../../../services/mockData';
import { SPECIALIZATIONS } from '../../../constants';
import { useApp } from '../../../context/AppContext';
import { useAuth } from '../../../context/AuthContext';
import apiClient from '../../../services/apiClient';
import Modal from '../../../components/common/Modal';
import ImageCropEditor, { isSupportedCropImageFile } from '../../../components/common/ImageCropEditor';
import SocialProfileLinks, { SocialPlatformIcon } from '../../../components/common/SocialProfileLinks';
import { AAROHI_PROFILE_IMAGE, DESIGNER_PROFILE_PHOTO_UPDATED_EVENT, isDemoDesignerAccount, loadAarohiProfileImage, loadCustomDesignerProfileImage } from '../../../utils/aarohiProfileImage';
import { SAMPLE_DESIGNER_STORES, getDesignerStoreImages, getDesignerStoreNames, loadDesignerMallIds, saveDesignerMallIds } from '../designerStoreDefaults';
import './DesignerPages.css';
import './ProfilePhotoManager.css';

const loadSavedProfile = () => {
  try { return JSON.parse(localStorage.getItem('zorevi-designer-profile') || '{}') || {}; }
  catch { return {}; }
};

const loadStoredJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; }
  catch { return fallback; }
};

const SOCIAL_ACCOUNT_FIELDS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'pinterest', label: 'Pinterest' },
];
const PROFILE_CITY_OPTIONS = [
  'Hyderabad', 'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Pune',
  'Ahmedabad', 'Jaipur', 'Lucknow', 'Kochi', 'Other',
];
const PROFILE_EXPERIENCE_OPTIONS = ['Fresher', '1–2 years', '3–5 years', '6–10 years', '10+ years'];
const PROFILE_CROP_RATIOS = [{ label: '1:1', value: 1 }];
const profilePhotoRemovedKey = (userId) => `zorevi-designer-profile-photo-removed:${userId}`;
const hasRemovedProfilePhoto = (userId) => {
  try { return Boolean(userId && localStorage.getItem(profilePhotoRemovedKey(userId)) === 'true'); }
  catch { return false; }
};

export default function DesignerProfile() {
  const { addToast } = useApp();
  const { user } = useAuth();
  const photoInputRef = useRef(null);
  const photoActionsRef = useRef(null);
  const mallPhotoInputRef = useRef(null);
  const storePhotoInputRef = useRef(null);
  const [savedProfile] = useState(loadSavedProfile);
  const [profileImage, setProfileImage] = useState(() => hasRemovedProfilePhoto(user?.id)
    ? null
    : isDemoDesignerAccount(user?.email) ? loadAarohiProfileImage() : loadCustomDesignerProfileImage(user?.id));
  const [profileCropFile, setProfileCropFile] = useState(null);
  const [profileCropSource, setProfileCropSource] = useState(null);
  const [photoActionsOpen, setPhotoActionsOpen] = useState(false);
  const [deletePhotoOpen, setDeletePhotoOpen] = useState(false);
  const [profilePhotoSaving, setProfilePhotoSaving] = useState(false);

  const [profileRecord, setProfileRecord] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [radius, setRadius] = useState('15 km');
  const [experience, setExperience] = useState('');
  const [bio, setBio] = useState('');
  const [selectedSpecializations, setSelectedSpecializations] = useState([]);
  const [skills, setSkills] = useState([]);
  const [availableMallIds, setAvailableMallIds] = useState(() => loadDesignerMallIds(savedProfile));
  const [mallStoreNames, setMallStoreNames] = useState(() => getDesignerStoreNames(savedProfile));
  const [mallStoreImages, setMallStoreImages] = useState(() => getDesignerStoreImages(savedProfile));
  const [socialAccounts, setSocialAccounts] = useState({ instagram: '', youtube: '', facebook: '', pinterest: '' });
  const [mallOverrides, setMallOverrides] = useState(() => loadStoredJson('zorevi-designer-mall-overrides', {}));
  const [customMalls, setCustomMalls] = useState(() => loadStoredJson('zorevi-designer-custom-malls', []));
  const [editingMall, setEditingMall] = useState(null);
  const [mallDraft, setMallDraft] = useState({ name: '', address: '', image: '', fashionStores: 1, storeName: '', storeImage: '' });
  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/designer/profile'), apiClient.get('/designer/profile/locations')]).then(([{ data }, { data: savedLocations }]) => {
      if (!active) return;
      setProfileRecord(data);
      const localPhoto = loadCustomDesignerProfileImage(user?.id);
      const hasDeletedPhoto = hasRemovedProfilePhoto(user?.id);
      setProfileImage(data.profileImagePath || (!hasDeletedPhoto && (localPhoto || (isDemoDesignerAccount(user?.email) ? loadAarohiProfileImage() : null))));
      setName(data.displayName || '');
      setTitle(data.title || '');
      setLocation(data.city || '');
      setPhone(data.phone || '');
      setAddress(data.address || '');
      setRadius(data.serviceRadius || '15 km');
      setExperience(data.experience || '');
      setBio(data.bio || '');
      setSkills(Array.isArray(data.skills) ? data.skills : []);
      setSelectedSpecializations(Array.isArray(data.specializations) ? data.specializations : []);
      setSocialAccounts({ instagram: '', youtube: '', facebook: '', pinterest: '', ...(data.socialAccounts || {}) });
      const locationRecords = Array.isArray(savedLocations) ? savedLocations : [];
      if (locationRecords.length) {
        const locationIds = locationRecords.map((item) => item.mallKey);
        const names = Object.fromEntries(locationRecords.filter((item) => item.storeName).map((item) => [item.mallKey, item.storeName]));
        const localCustom = loadStoredJson('zorevi-designer-custom-malls', []);
        const knownIds = new Set(mockMalls.map((mall) => mall.id));
        const recordsById = Object.fromEntries(locationRecords.map((item) => [item.mallKey, item]));
        const updatedOverrides = { ...loadStoredJson('zorevi-designer-mall-overrides', {}) };
        locationRecords.filter((item) => knownIds.has(item.mallKey)).forEach((item) => {
          updatedOverrides[item.mallKey] = { ...updatedOverrides[item.mallKey], id: item.mallKey, name: item.mallName, address: item.address, location: item.city, fashionStores: item.fashionStores };
        });
        const customIds = new Set(localCustom.map((mall) => mall.id));
        const serverCustom = locationRecords.filter((item) => !knownIds.has(item.mallKey) && !customIds.has(item.mallKey)).map((item) => ({ id: item.mallKey, name: item.mallName, address: item.address, location: item.city, fashionStores: item.fashionStores, image: '/images/mall-lakeside.jpg' }));
        const restoredCustom = [...localCustom.map((mall) => {
          const record = recordsById[mall.id];
          return record ? { ...mall, name: record.mallName, address: record.address, location: record.city, fashionStores: record.fashionStores } : mall;
        }), ...serverCustom];
        setAvailableMallIds(locationIds);
        setMallStoreNames(names);
        setMallOverrides(updatedOverrides);
        setCustomMalls(restoredCustom);
      } else {
        setAvailableMallIds([]);
        setMallStoreNames({});
      }
      setProfileLoadError('');
    }).catch((error) => {
      if (active) setProfileLoadError(error.message || 'Could not load your designer profile.');
    }).finally(() => {
      if (active) setProfileLoading(false);
    });
    return () => { active = false; };
  }, [user?.email, user?.id]);

  useEffect(() => {
    if (!photoActionsOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!photoActionsRef.current?.contains(event.target)) setPhotoActionsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPhotoActionsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [photoActionsOpen]);

  const malls = [...mockMalls, ...customMalls].map((mall) => ({ ...mall, ...(mallOverrides[mall.id] || {}) }));
  const availableMalls = malls.filter((mall) => mall.fashionStores > 0);

  const saveProfile = async (successMessage) => {
    if (!profileRecord) return;
    if (!name.trim() || !title.trim() || !phone.trim() || !address.trim() || !location.trim() || !experience.trim() || !skills.length) {
      addToast('Complete your name, title, phone, address, city, experience, and at least one skill before saving.', 'error');
      return;
    }
    setProfileSaving(true);
    try {
      const response = await apiClient.put('/designer/profile', {
        displayName: name.trim(),
        title: title.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: location.trim(),
        serviceRadius: radius || null,
        experience: experience.trim(),
        bio: bio.trim() || null,
        skills,
        specializations: selectedSpecializations.length ? selectedSpecializations : skills,
        startingPrice: profileRecord.startingPrice ?? 0,
        portfolioLink: profileRecord.portfolioLink || null,
        socialAccounts,
      });
      setProfileRecord(response.data);
      setName(response.data.displayName || '');
      setTitle(response.data.title || '');
      setLocation(response.data.city || '');
      setPhone(response.data.phone || '');
      setAddress(response.data.address || '');
      setRadius(response.data.serviceRadius || '15 km');
      setExperience(response.data.experience || '');
      setBio(response.data.bio || '');
      setSkills(Array.isArray(response.data.skills) ? response.data.skills : []);
      setSelectedSpecializations(Array.isArray(response.data.specializations) ? response.data.specializations : []);
      setSocialAccounts({ instagram: '', youtube: '', facebook: '', pinterest: '', ...(response.data.socialAccounts || {}) });
      addToast(successMessage, 'success');
    } catch (error) {
      addToast(error.message || 'Could not save your designer profile.', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const saveSocialAccounts = () => saveProfile('Social media accounts saved.');
  const persistMallLocations = async (ids, mallList = malls, storeNames = mallStoreNames) => {
    const selected = mallList.filter((mall) => ids.includes(mall.id));
    const { data } = await apiClient.put('/designer/profile/locations', {
      locations: selected.map((mall) => ({
        mallKey: mall.id,
        mallName: mall.name,
        address: mall.address,
        city: mall.location || location || 'Hyderabad',
        fashionStores: Math.max(0, Number(mall.fashionStores) || 0),
        storeName: storeNames[mall.id] || null,
      })),
    });
    return data;
  };

  const saveMallLocations = async () => {
    try {
      await persistMallLocations(availableMallIds);
      saveDesignerMallIds(availableMallIds);
      const stored = loadSavedProfile();
      localStorage.setItem('zorevi-designer-profile', JSON.stringify({ ...stored, availableMallIds, mallStoreNames, mallStoreImages, mallStoreNamesConfigured: true, mallStoreImagesConfigured: true }));
      addToast('Fashion stores/malls saved to your account.', 'success');
    } catch (error) {
      addToast(error.message || 'Mall locations could not be saved.', 'error');
    }
  };

  const openMallEditor = (mall) => {
    setEditingMall(mall ? { id: mall.id, isCustom: customMalls.some((item) => item.id === mall.id) } : { id: `custom-${Date.now()}`, isCustom: true });
    setMallDraft(mall ? { name: mall.name, address: mall.address, image: mall.image, fashionStores: mall.fashionStores || 1, storeName: mallStoreNames[mall.id] || '', storeImage: mallStoreImages[mall.id] || SAMPLE_DESIGNER_STORES[mall.id]?.image || '/images/boutique-interior-minimal.jpg' } : { name: '', address: location, image: '/images/mall-lakeside.jpg', fashionStores: 1, storeName: '', storeImage: '' });
  };

  const saveMall = async () => {
    if (!mallDraft.name.trim() || !mallDraft.address.trim()) {
      addToast('Enter the mall name and address before saving.', 'error');
      return;
    }
    const nextMall = { id: editingMall.id, name: mallDraft.name.trim(), address: mallDraft.address.trim(), location: location || 'Hyderabad', image: mallDraft.image || '/images/mall-lakeside.jpg', fashionStores: Math.max(1, Number(mallDraft.fashionStores) || 1) };
    const nextOverrides = editingMall.isCustom ? mallOverrides : { ...mallOverrides, [editingMall.id]: nextMall };
    const nextCustomMalls = editingMall.isCustom ? [...customMalls.filter((mall) => mall.id !== editingMall.id), nextMall] : customMalls;
    const nextAvailableMallIds = availableMallIds.includes(nextMall.id) ? availableMallIds : [...availableMallIds, nextMall.id];
    const nextMallStoreNames = { ...mallStoreNames };
    if (mallDraft.storeName.trim()) nextMallStoreNames[nextMall.id] = mallDraft.storeName.trim();
    else delete nextMallStoreNames[nextMall.id];
    const nextMallStoreImages = { ...mallStoreImages };
    if (mallDraft.storeImage) nextMallStoreImages[nextMall.id] = mallDraft.storeImage;
    else if (!mallDraft.storeName.trim()) delete nextMallStoreImages[nextMall.id];
    try {
      const nextMalls = [...mockMalls, ...nextCustomMalls].map((mall) => ({ ...mall, ...(nextOverrides[mall.id] || {}) }));
      await persistMallLocations(nextAvailableMallIds, nextMalls, nextMallStoreNames);
      localStorage.setItem('zorevi-designer-mall-overrides', JSON.stringify(nextOverrides));
      localStorage.setItem('zorevi-designer-custom-malls', JSON.stringify(nextCustomMalls));
      saveDesignerMallIds(nextAvailableMallIds);
      localStorage.setItem('zorevi-designer-profile', JSON.stringify({ ...loadSavedProfile(), availableMallIds: nextAvailableMallIds, mallStoreNames: nextMallStoreNames, mallStoreImages: nextMallStoreImages, mallStoreNamesConfigured: true, mallStoreImagesConfigured: true }));
      setMallOverrides(nextOverrides);
      setCustomMalls(nextCustomMalls);
      setAvailableMallIds(nextAvailableMallIds);
      setMallStoreNames(nextMallStoreNames);
      setMallStoreImages(nextMallStoreImages);
      setEditingMall(null);
      addToast('Mall and store details saved. Images remain in this browser.', 'success');
    } catch (error) {
      addToast(error.message || 'Mall details could not be saved.', 'error');
    }
  };

  const handleStorePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Choose an image file for your fashion store.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 900 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setMallDraft((current) => ({ ...current, storeImage: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      image.onerror = () => addToast('Could not load that store image. Please try another file.', 'error');
      image.src = reader.result;
    };
    reader.onerror = () => addToast('Could not load that store image. Please try another file.', 'error');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleMallPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Choose an image file for this mall.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 900 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setMallDraft((current) => ({ ...current, image: canvas.toDataURL('image/jpeg', 0.8) }));
      };
      image.onerror = () => addToast('Could not load that image. Please try another file.', 'error');
      image.src = reader.result;
    };
    reader.onerror = () => addToast('Could not load that image. Please try another file.', 'error');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleSpec = (spec) => {
    setSelectedSpecializations((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
      addToast('Added skill', 'info');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await saveProfile('Designer profile and specializations saved.');
  };

  const toggleMall = (mallId) => {
    setAvailableMallIds((current) => current.includes(mallId)
      ? current.filter((id) => id !== mallId)
      : [...current, mallId]);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isSupportedCropImageFile(file)) {
      addToast('Choose a JPG, PNG, or WEBP image for your profile photo.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      addToast('Choose a profile photo 5 MB or smaller.', 'error');
      e.target.value = '';
      return;
    }
    setProfileCropSource(null);
    setProfileCropFile(file);
    e.target.value = '';
  };

  const openPhotoPicker = () => {
    const input = photoInputRef.current;
    if (!input) return;
    input.removeAttribute('capture');
    input.click();
  };

  const handlePhotoAction = (action) => {
    setPhotoActionsOpen(false);
    if (action === 'delete') setDeletePhotoOpen(true);
    if (action === 'camera') openPhotoPicker();
    if (action === 'edit' && profileImage) {
      setProfileCropFile(null);
      setProfileCropSource(profileImage);
    }
  };

  const handleProfileCropDone = async (blob) => {
    if (blob.size > 5 * 1024 * 1024) {
      throw new Error('The cropped profile photo must be 5 MB or smaller.');
    }
    const file = new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' });
    const form = new FormData();
    form.append('file', file);
    setProfilePhotoSaving(true);
    try {
      const { data } = await apiClient.postForm('/designer/profile/photo', form);
      if (!data?.profileImagePath) throw new Error('The profile photo was uploaded, but the updated profile was not returned.');
      setProfileRecord(data);
      setProfileImage(data.profileImagePath);
      window.dispatchEvent(new CustomEvent(DESIGNER_PROFILE_PHOTO_UPDATED_EVENT, {
        detail: { profileImagePath: data.profileImagePath },
      }));
      try {
        localStorage.removeItem(`zorevi-designer-profile-photo:${user?.id}`);
        localStorage.removeItem('zorevi-designer-profile-photo');
        localStorage.removeItem(profilePhotoRemovedKey(user?.id));
      } catch {
        addToast('Photo saved, but old browser photo data could not be cleared.', 'info');
      }
      setProfileCropFile(null);
      setProfileCropSource(null);
      addToast('Profile photo updated.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not upload this profile photo.', 'error');
      throw error;
    } finally {
      setProfilePhotoSaving(false);
    }
  };

  const removeProfilePhoto = async () => {
    setProfilePhotoSaving(true);
    try {
      const { data } = await apiClient.delete('/designer/profile/photo');
      if (!data || data.profileImagePath) throw new Error('The profile photo could not be removed.');
      setProfileRecord(data);
      setProfileImage(null);
      window.dispatchEvent(new CustomEvent(DESIGNER_PROFILE_PHOTO_UPDATED_EVENT, {
        detail: { profileImagePath: null },
      }));
      setDeletePhotoOpen(false);
      try {
        localStorage.removeItem(`zorevi-designer-profile-photo:${user?.id}`);
        localStorage.removeItem('zorevi-designer-profile-photo');
        localStorage.setItem(profilePhotoRemovedKey(user?.id), 'true');
      } catch {
        addToast('Photo deleted, but the default-avatar preference could not be saved in this browser.', 'info');
      }
      addToast('Profile photo deleted.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not delete the profile photo.', 'error');
    } finally {
      setProfilePhotoSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', width: '100%', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
            My Stylist Profile
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
            Keep your designer bio, service radius, and fashion credentials updated for clients.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link to="/designers/des-001" target="_blank" className="zorevi-btn zorevi-btn--outline" style={{ background: '#FFFFFF', borderColor: '#7132B5', color: '#7132B5' }}>
            <Eye size={15} /> Preview Profile
          </Link>
        </div>
      </div>

      {profileLoadError && <p role="alert" style={{ color: '#B42318', margin: '0 0 16px' }}>{profileLoadError}</p>}

      <form id="designer-profile-form" onSubmit={handleSave}>
        {/* Profile Card */}
        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <div className="designer-profile-card__header">
            <div className="designer-profile-card__identity">
              <div className="designer-photo-manager" ref={photoActionsRef}>
                <button
                  type="button"
                  className="designer-photo-manager__trigger"
                  onClick={() => setPhotoActionsOpen(true)}
                  aria-label="Manage profile photo"
                  aria-haspopup="menu"
                  aria-expanded={photoActionsOpen}
                  disabled={profilePhotoSaving}
                >
                  {profileImage
                    ? <img src={profileImage} alt="" onError={(e) => { e.currentTarget.onerror = null; if (isDemoDesignerAccount(user?.email)) e.currentTarget.src = AAROHI_PROFILE_IMAGE; else setProfileImage(null); }} />
                    : <span aria-hidden="true">{(name || 'D').trim().charAt(0).toUpperCase()}</span>}
                </button>
                <button type="button" className="designer-photo-manager__camera" onClick={openPhotoPicker} aria-label="Upload profile photo" title="Upload profile photo" disabled={profilePhotoSaving}>
                  <Camera size={17} />
                </button>
                <input ref={photoInputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handlePhotoChange} style={{ display: 'none' }} />
                {photoActionsOpen && (
                  <div className="designer-photo-manager__menu" role="menu" aria-label="Profile photo actions">
                    <button type="button" role="menuitem" onClick={() => handlePhotoAction('delete')} disabled={!profileImage || profilePhotoSaving}>
                      <Trash2 size={18} /> Delete Photo
                    </button>
                    <button type="button" role="menuitem" onClick={() => handlePhotoAction('camera')} disabled={profilePhotoSaving}>
                      <Camera size={18} /> Update Photo
                    </button>
                    <button type="button" role="menuitem" onClick={() => handlePhotoAction('edit')} disabled={!profileImage || profilePhotoSaving}>
                      <Pencil size={18} /> Edit Photo
                    </button>
                  </div>
                )}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#1E1B4B', margin: 0 }}>{name}</h3>
                  <CheckCircle2 size={18} color="#10B981" />
                </div>
                <span style={{ fontSize: '0.85rem', color: '#6B7280' }}>{title || 'Personal Stylist'}</span>
              </div>
            </div>
            <button type="submit" className="zorevi-btn zorevi-btn--primary designer-profile-card__save" disabled={profileLoading || profileSaving || !profileRecord}>
              <Save size={15} /> {profileLoading ? 'Loading profile...' : profileSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="zorevi-auth-field">
              <label>Full Name *</label>
              <input type="text" className="zorevi-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="zorevi-auth-field">
              <label>Professional Role *</label>
              <input type="text" className="zorevi-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div className="zorevi-auth-field">
              <label>City *</label>
              <select className="zorevi-input" value={location} onChange={(e) => setLocation(e.target.value)} required>
                <option value="">Select your city</option>
                {location && !PROFILE_CITY_OPTIONS.includes(location) && <option value={location}>{location}</option>}
                {PROFILE_CITY_OPTIONS.map((city) => <option value={city} key={city}>{city}</option>)}
              </select>
            </div>

            <div className="zorevi-auth-field">
              <label>Mobile Number *</label>
              <input type="tel" className="zorevi-input" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>

            <div className="zorevi-auth-field" style={{ gridColumn: '1 / -1' }}>
              <label>Address *</label>
              <textarea className="zorevi-textarea" rows="3" value={address} onChange={(e) => setAddress(e.target.value)} required />
            </div>

            <div className="zorevi-auth-field">
              <label>Service Coverage Area</label>
              <select className="zorevi-input" value={radius} onChange={(e) => setRadius(e.target.value)}>
                <option value="5 km">5 km radius</option>
                <option value="10 km">10 km radius</option>
                <option value="15 km">15 km radius</option>
                <option value="25 km">25 km (All Hyderabad)</option>
              </select>
            </div>

            <div className="zorevi-auth-field">
              <label>Years of Experience *</label>
              <select className="zorevi-input" value={experience} onChange={(e) => setExperience(e.target.value)} required>
                <option value="">Select your experience</option>
                {experience && !PROFILE_EXPERIENCE_OPTIONS.includes(experience) && <option value={experience}>{experience}</option>}
                {PROFILE_EXPERIENCE_OPTIONS.map((item) => <option value={item} key={item}>{item}</option>)}
              </select>
            </div>
          </div>

          <div className="zorevi-auth-field" style={{ marginTop: '8px' }}>
            <label>About Me</label>
            <textarea className="zorevi-textarea" rows="4" value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
            <div><h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', margin: '0 0 6px' }}>My Fashion Stores/Malls</h3><p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '0 0 16px' }}>Choose where clients can meet you, and add the name of your store at each mall.</p></div>
            <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => openMallEditor(null)}><Plus size={15} /> Add a store/mall</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))', gap: '12px' }}>
            {availableMalls.map((mall) => (
              <article key={mall.id} style={{ overflow: 'hidden', border: availableMallIds.includes(mall.id) ? '1px solid #BFA9E8' : '1px solid #EEE9F5', borderRadius: '13px', background: availableMallIds.includes(mall.id) ? '#FAF8FE' : '#fff' }}>
                <img src={mallStoreImages[mall.id] || SAMPLE_DESIGNER_STORES[mall.id]?.image || '/images/boutique-interior-minimal.jpg'} alt={`${mallStoreNames[mall.id] || 'Fashion'} boutique interior`} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/boutique-interior-minimal.jpg'; }} style={{ display: 'block', width: '100%', height: '150px', objectFit: 'cover', background: '#F3EEFB' }} />
                <div style={{ padding: '11px' }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={availableMallIds.includes(mall.id)} onChange={() => toggleMall(mall.id)} style={{ accentColor: '#7043C5', marginTop: '3px' }} />
                    <span><strong style={{ display: 'block', color: '#30283C', fontSize: '0.84rem' }}>{mallStoreNames[mall.id] || 'Store name not set'}</strong><small style={{ display: 'block', color: '#7043C5', fontSize: '0.72rem', fontWeight: 600, marginTop: '3px' }}>At {mall.name}</small><small style={{ display: 'block', color: '#817A89', fontSize: '0.72rem', marginTop: '3px' }}>{mall.address}</small><small style={{ display: 'block', color: '#817A89', fontSize: '0.72rem', marginTop: '4px' }}>{mall.fashionStores} fashion stores in mall</small></span>
                  </label>
                  <button type="button" onClick={() => openMallEditor(mall)} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', margin: '10px 0 0 23px', padding: 0, border: 0, background: 'transparent', color: '#7043C5', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}><Pencil size={12} /> Edit mall, store &amp; photo</button>
                </div>
              </article>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}><button type="button" className="zorevi-btn zorevi-btn--primary" onClick={saveMallLocations}><Save size={15} /> Save fashion stores/malls</button></div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', margin: '0 0 6px' }}>Social media accounts</h3>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '0 0 16px' }}>Add public profile links so clients can discover more of your work.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
            {SOCIAL_ACCOUNT_FIELDS.map(({ key, label }) => (
              <div className="zorevi-auth-field" key={key}>
                <label htmlFor={`social-${key}`} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  {(key === 'instagram' || key === 'youtube') && <SocialPlatformIcon platform={key} size={16} />}
                  {label}
                </label>
                <input id={`social-${key}`} type="url" className="zorevi-input" placeholder={`https://${key}.com/your-profile`} value={socialAccounts[key]} onChange={(e) => setSocialAccounts((current) => ({ ...current, [key]: e.target.value }))} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginTop: '14px' }}>
            <small style={{ color: '#6B7280' }}>Social profile preview · icons activate when a valid URL is saved.</small>
            <SocialProfileLinks accounts={socialAccounts} owner={name || 'Designer'} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}><button type="button" className="zorevi-btn zorevi-btn--primary" onClick={saveSocialAccounts}><Save size={15} /> Save social accounts</button></div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', margin: '0 0 6px' }}>Previous design works</h3>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '0 0 16px' }}>A quick look at four featured projects from your portfolio.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            {[
              { title: 'Bridal Elegance', category: 'Bridal styling', image: '/images/portfolio-bridal-hd.jpg' },
              { title: 'Modern Classics', category: 'Contemporary', image: '/images/portfolio-classics-hd.jpg' },
              { title: 'Family Festive', category: 'Family styling', image: '/images/portfolio-family-hd.jpg' },
              { title: 'Fusion Celebration', category: 'Fusion wear', image: '/images/portfolio-fusion-hd.jpg' },
            ].map((work) => (
              <article key={work.title} style={{ overflow: 'hidden', border: '1px solid #EEE9F5', borderRadius: '13px', background: '#FCFBFE' }}>
                <img src={work.image} alt={work.title} style={{ display: 'block', width: '100%', height: '160px', objectFit: 'cover', objectPosition: 'top' }} />
                <div style={{ padding: '10px 12px' }}><strong style={{ display: 'block', color: '#30283C', fontSize: '0.84rem' }}>{work.title}</strong><small style={{ color: '#817A89', fontSize: '0.72rem' }}>{work.category}</small></div>
              </article>
            ))}
          </div>
        </div>

        {/* Specializations & Skills */}
        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '8px' }}>
            Specializations
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', marginBottom: '16px' }}>
            Select the categories your studio specializes in.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '24px' }}>
            {SPECIALIZATIONS.map((spec) => (
              <button
                type="button"
                key={spec}
                className={`zorevi-chip ${selectedSpecializations.includes(spec) ? 'active' : ''}`}
                onClick={() => toggleSpec(spec)}
              >
                {selectedSpecializations.includes(spec) && <CheckCircle2 size={13} />} {spec}
              </button>
            ))}
          </div>

          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '8px' }}>
            Core Styling Skills
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
            {skills.map((sk) => (
              <span key={sk} style={{ padding: '6px 14px', background: '#F5F0FF', color: '#7C3AED', borderRadius: '9999px', fontSize: '0.82rem', fontWeight: '600', border: '1px solid #DDD6FE' }}>
                {sk}
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px', maxWidth: '380px' }}>
            <input
              type="text"
              className="zorevi-input"
              placeholder="Add skill (e.g. Body Typing)..."
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
            />
            <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={handleAddSkill}>
              <Plus size={16} /> Add
            </button>
          </div>
        </div>

        {editingMall && (
          <Modal isOpen={Boolean(editingMall)} onClose={() => setEditingMall(null)} title={editingMall.isCustom && !customMalls.some((mall) => mall.id === editingMall.id) ? 'Add store/mall' : 'Edit store/mall'} maxWidth="560px">
            <div onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '12px', background: '#F3EEFB' }}>
                  <img src={mallDraft.image} alt={mallDraft.name || 'Mall preview'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/mall-lakeside.jpg'; }} style={{ display: 'block', width: '100%', height: '130px', objectFit: 'cover' }} />
                  <button type="button" onClick={() => mallPhotoInputRef.current?.click()} className="zorevi-btn zorevi-btn--outline" style={{ position: 'absolute', right: '6px', bottom: '6px', padding: '6px 8px', background: '#fff', fontSize: '0.7rem' }}><Upload size={12} /> Mall photo</button>
                  <input ref={mallPhotoInputRef} type="file" accept="image/*" onChange={handleMallPhotoChange} style={{ display: 'none' }} />
                </div>
                <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '12px', background: '#F3EEFB' }}>
                  <img src={mallDraft.storeImage || '/images/boutique-interior-minimal.jpg'} alt={mallDraft.storeName || 'Fashion store preview'} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/boutique-interior-minimal.jpg'; }} style={{ display: 'block', width: '100%', height: '130px', objectFit: 'cover' }} />
                  <button type="button" onClick={() => storePhotoInputRef.current?.click()} className="zorevi-btn zorevi-btn--outline" style={{ position: 'absolute', right: '6px', bottom: '6px', padding: '6px 8px', background: '#fff', fontSize: '0.7rem' }}><Upload size={12} /> Store photo</button>
                  <input ref={storePhotoInputRef} type="file" accept="image/*" onChange={handleStorePhotoChange} style={{ display: 'none' }} />
                </div>
              </div>
              <div className="zorevi-auth-field"><label>Your store name</label><input className="zorevi-input" value={mallDraft.storeName} onChange={(e) => setMallDraft((current) => ({ ...current, storeName: e.target.value }))} placeholder="e.g. Aarohi Design Studio" /><small style={{ display: 'block', color: '#817A89', fontSize: '0.74rem', marginTop: '5px' }}>Add the store you own or run at this mall.</small></div>
              <div className="zorevi-auth-field"><label>Mall name *</label><input className="zorevi-input" value={mallDraft.name} onChange={(e) => setMallDraft((current) => ({ ...current, name: e.target.value }))} placeholder="e.g. City Centre Mall" /></div>
              <div className="zorevi-auth-field"><label>Address *</label><input className="zorevi-input" value={mallDraft.address} onChange={(e) => setMallDraft((current) => ({ ...current, address: e.target.value }))} placeholder="Area, city, postal code" /></div>
              <div className="zorevi-auth-field"><label>Fashion stores</label><input className="zorevi-input" type="number" min="1" value={mallDraft.fashionStores} onChange={(e) => setMallDraft((current) => ({ ...current, fashionStores: e.target.value }))} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '9px', marginTop: '18px' }}><button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setEditingMall(null)}>Cancel</button><button type="button" className="zorevi-btn zorevi-btn--primary" onClick={saveMall}><Save size={14} /> Save mall</button></div>
            </div>
          </Modal>
        )}

      </form>

      <ImageCropEditor
        isOpen={Boolean(profileCropFile || profileCropSource)}
        file={profileCropFile}
        source={profileCropSource}
        aspectRatios={PROFILE_CROP_RATIOS}
        title="Edit Profile Photo"
        onCancel={() => { setProfileCropFile(null); setProfileCropSource(null); }}
        onDone={handleProfileCropDone}
      />
      <Modal
        isOpen={deletePhotoOpen}
        onClose={() => { if (!profilePhotoSaving) setDeletePhotoOpen(false); }}
        title="Are you sure you want to delete this photo?"
        maxWidth="460px"
      >
        <div className="designer-photo-dialog">
          <div className="designer-photo-dialog__icon"><Trash2 size={30} /></div>
          <div className="designer-photo-dialog__actions">
            <button type="button" className="designer-photo-dialog__cancel" onClick={() => setDeletePhotoOpen(false)} disabled={profilePhotoSaving}>Cancel</button>
            <button type="button" className="designer-photo-dialog__confirm" onClick={removeProfilePhoto} disabled={profilePhotoSaving}>
              {profilePhotoSaving ? 'Deleting…' : 'Yes, Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

