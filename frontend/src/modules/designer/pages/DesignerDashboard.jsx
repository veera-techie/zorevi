import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Banknote, Briefcase, CalendarDays, CheckCircle2,
  Clock3, Eye, Heart, LockKeyhole, MapPin, Pencil, ShieldCheck, Star,
  TrendingUp, Users,
} from 'lucide-react';
import { mockDesigners, mockMalls } from '../../../services/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import { normalizeBookingStatusKey } from '../../../utils';
import SocialProfileLinks from '../../../components/common/SocialProfileLinks';
import { AAROHI_PROFILE_IMAGE, isDemoDesignerAccount, loadAarohiProfileImage, loadCustomDesignerProfileImage } from '../../../utils/aarohiProfileImage';
import { SAMPLE_DESIGNER_STORES, getDesignerStoreImages, getDesignerStoreNames, loadDesignerMallIds, saveDesignerMallIds } from '../designerStoreDefaults';
import './DesignerPages.css';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const loadSavedProfile = () => {
  try { return JSON.parse(localStorage.getItem('zorevi-designer-profile') || '{}') || {}; }
  catch { return {}; }
};

const loadStoredJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; }
  catch { return fallback; }
};

export default function DesignerDashboard() {
  const { bookings: appBookings, addToast, acceptBookingRequest } = useApp();
  const { user } = useAuth();
  const [savedProfile, setSavedProfile] = useState(loadSavedProfile);
  const [dashboardReviews, setDashboardReviews] = useState([]);
  const [mallOverrides, setMallOverrides] = useState(() => loadStoredJson('zorevi-designer-mall-overrides', {}));
  const [customMalls, setCustomMalls] = useState(() => loadStoredJson('zorevi-designer-custom-malls', []));
  const [selectedMallIds, setSelectedMallIds] = useState(() => loadDesignerMallIds(savedProfile));
  const [draftMallIds, setDraftMallIds] = useState(() => loadDesignerMallIds(savedProfile));
  const [isEditingLocations, setIsEditingLocations] = useState(false);
  useEffect(() => {
    let active = true;
    apiClient.get('/designer/profile').then(({ data }) => {
      if (!active) return;
      const profile = {
        ...loadSavedProfile(), id: data.userId, designerCode: data.designerCode,
        name: data.displayName || user?.name || 'Designer', title: data.title || '',
        location: data.city || '', serviceRadius: data.serviceRadius || '', experience: data.experience || '', bio: data.bio || '',
        startingPrice: Number(data.startingPrice || 0), specializations: data.specializations || [],
        socialAccounts: data.socialAccounts || {}, profileImagePath: data.profileImagePath || null,
      };
      setSavedProfile(profile);
      try { localStorage.setItem('zorevi-designer-profile', JSON.stringify(profile)); } catch { /* The API response remains in component state. */ }
    }).catch((error) => addToast(error.message || 'Could not load your designer profile.', 'error'));
    apiClient.get('/designer/reviews').then(({ data }) => { if (active && Array.isArray(data)) setDashboardReviews(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load your review summary.', 'error'); });
    return () => { active = false; };
  }, [addToast, user?.id, user?.name]);
  useEffect(() => {
    let active = true;
    apiClient.get('/designer/profile/locations').then(({ data }) => {
      if (!active || !Array.isArray(data)) return;
      const records = data;
      const ids = records.map((item) => item.mallKey);
      const names = Object.fromEntries(records.filter((item) => item.storeName).map((item) => [item.mallKey, item.storeName]));
      const known = new Set(mockMalls.map((mall) => mall.id));
      const nextOverrides = { ...loadStoredJson('zorevi-designer-mall-overrides', {}) };
      records.filter((item) => known.has(item.mallKey)).forEach((item) => {
        nextOverrides[item.mallKey] = { ...nextOverrides[item.mallKey], id: item.mallKey, name: item.mallName, address: item.address, location: item.city, fashionStores: item.fashionStores };
      });
      const storedCustom = loadStoredJson('zorevi-designer-custom-malls', []);
      const customIds = new Set(storedCustom.map((mall) => mall.id));
      const serverCustom = records.filter((item) => !known.has(item.mallKey) && !customIds.has(item.mallKey)).map((item) => ({ id: item.mallKey, name: item.mallName, address: item.address, location: item.city, fashionStores: item.fashionStores, image: '/images/mall-lakeside.jpg' }));
      const nextCustom = [...storedCustom.map((mall) => {
        const record = records.find((item) => item.mallKey === mall.id);
        return record ? { ...mall, name: record.mallName, address: record.address, location: record.city, fashionStores: record.fashionStores } : mall;
      }), ...serverCustom];
      const nextProfile = { ...loadSavedProfile(), availableMallIds: ids, mallStoreNames: names, mallStoreNamesConfigured: true };
      setMallOverrides(nextOverrides);
      setCustomMalls(nextCustom);
      setSavedProfile((current) => ({ ...current, availableMallIds: ids, mallStoreNames: names, mallStoreNamesConfigured: true }));
      setSelectedMallIds(ids);
      setDraftMallIds(ids);
      try {
        localStorage.setItem('zorevi-designer-mall-overrides', JSON.stringify(nextOverrides));
        localStorage.setItem('zorevi-designer-custom-malls', JSON.stringify(nextCustom));
        localStorage.setItem('zorevi-designer-profile', JSON.stringify(nextProfile));
      } catch { /* Backend remains the source of truth for mall selections and store names. */ }
    }).catch((error) => addToast(error.message || 'Could not load your saved mall locations.', 'error'));
    return () => { active = false; };
  }, []);
  const designer = { ...mockDesigners[0], ...savedProfile, id: user?.id || savedProfile.id, name: savedProfile.name || user?.name || 'Designer' };
  const profilePhoto = savedProfile.profileImagePath || loadCustomDesignerProfileImage(user?.id)
    || (isDemoDesignerAccount(user?.email) ? loadAarohiProfileImage() : null);
  const availableMalls = [...mockMalls, ...customMalls].map((mall) => ({ ...mall, ...(mallOverrides[mall.id] || {}) })).filter((mall) => mall.fashionStores > 0);
  const selectedMalls = availableMalls.filter((mall) => selectedMallIds.includes(mall.id));
  const storeNames = getDesignerStoreNames(savedProfile);
  const storeImages = getDesignerStoreImages(savedProfile);
  const saveMallLocations = async () => {
    try {
      const idsToSave = [...draftMallIds];
      const selected = availableMalls.filter((mall) => idsToSave.includes(mall.id));
      const nextMallNames = getDesignerStoreNames(savedProfile);
      await apiClient.put('/designer/profile/locations', {
        locations: selected.map((mall) => ({ mallKey: mall.id, mallName: mall.name, address: mall.address, city: mall.location || 'Hyderabad', fashionStores: Math.max(0, Number(mall.fashionStores) || 0), storeName: nextMallNames[mall.id] || null })),
      });
      const updatedProfile = { ...savedProfile, availableMallIds: idsToSave, mallStoreNames: storeNames, mallStoreImages: storeImages, mallStoreNamesConfigured: true, mallStoreImagesConfigured: true };
      const saveMode = saveDesignerMallIds(idsToSave);
      try { localStorage.setItem('zorevi-designer-profile', JSON.stringify(updatedProfile)); }
      catch { /* The dedicated location key remains saved if the profile is over storage quota. */ }
      setSavedProfile((current) => ({ ...current, availableMallIds: idsToSave, mallStoreNames: storeNames, mallStoreImages: storeImages, mallStoreNamesConfigured: true, mallStoreImagesConfigured: true }));
      setDraftMallIds(idsToSave);
      setSelectedMallIds(idsToSave);
      setIsEditingLocations(false);
      const countMessage = `${idsToSave.length} location${idsToSave.length === 1 ? '' : 's'} saved`;
      addToast(`${countMessage} to your account.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not save mall locations.', 'error');
    }
  };

  const sharedBookings = (appBookings || []).filter((booking) => booking.designerId === designer.id);
  const pendingRequests = sharedBookings.filter((b) => ['pending', 'alternative'].includes(normalizeBookingStatusKey(b.status)));
  const awaitingAdvance = sharedBookings.filter((b) => normalizeBookingStatusKey(b.status) === 'accepted');
  const upcomingBookings = sharedBookings.filter((b) => ['confirmed', 'upcoming'].includes(normalizeBookingStatusKey(b.status)));
  const completedBookings = sharedBookings.filter((b) => normalizeBookingStatusKey(b.status) === 'completed');
  const verifiedEarnings = sharedBookings.reduce((sum, booking) => sum + Number(booking.paidAdvanceAmount || 0) + Number(booking.paidBalanceAmount || 0), 0);
  const averageRating = dashboardReviews.length ? (dashboardReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / dashboardReviews.length).toFixed(1) : '—';

  const photos = [
    { title: 'Bridal Elegance', image: '/images/portfolio-bridal-hd.jpg' },
    { title: 'Modern Classics', image: '/images/portfolio-classics-hd.jpg' },
    { title: 'Family Styling', image: '/images/portfolio-family-hd.jpg' },
  ];

  const metrics = [
    { label: 'Pending Requests', value: String(pendingRequests.length).padStart(2, '0'), note: `${awaitingAdvance.length} awaiting advance`, icon: CalendarDays },
    { label: 'Upcoming Bookings', value: String(upcomingBookings.length).padStart(2, '0'), note: 'Confirmed sessions', icon: Clock3 },
    { label: 'Completed Bookings', value: String(completedBookings.length), icon: CheckCircle2 },
    { label: 'Verified Earnings', value: money(verifiedEarnings), icon: Banknote },
    { label: 'Average Rating', value: `${averageRating}/5`, rating: true, icon: Star },
    { label: 'Profile Views', value: '—', note: 'Not tracked yet', icon: Eye },
  ];

  return (
    <div className="zorevi-designer-dash">
      <section className="studio-hero" aria-label="Welcome banner">
        <div className="studio-hero__copy">
          <span className="studio-eyebrow">YOUR CREATIVE STUDIO</span>
          <h1>Welcome back, {designer.name.split(' ')[0]}</h1>
          <p>Your fashion studio, clients, and bookings at a glance.</p>
          <Link to="/designer/services" className="studio-hero__button">Manage your services <ArrowRight size={15} /></Link>
        </div>
        <img src="/images/hero-banner-group-generated.png" alt="Models in festive Indian fashion" />
      </section>

      <section className="studio-metrics" aria-label="Performance metrics">
        {metrics.map(({ label, value, change, note, rating, icon: Icon }) => (
          <article className="studio-metric" key={label}>
            <div className="studio-metric__top"><span className="studio-icon"><Icon size={17} /></span>
              {change && <span className="studio-growth"><TrendingUp size={12} />{change}</span>}
            </div>
            <span className="studio-metric__label">{label}</span>
            <strong className="studio-metric__value">{value}</strong>
            {rating ? <span className="studio-stars" aria-label="5 star rating">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={11} fill="currentColor" />)}</span> : note && <span className="studio-metric__note">{note}</span>}
          </article>
        ))}
      </section>

      <section className="studio-overview" aria-label="Designer studio overview">
        <article className="studio-card studio-profile">
          <div className="studio-profile__identity">
            {profilePhoto
              ? <img src={profilePhoto} alt={designer.name} onError={(e) => { e.currentTarget.onerror = null; if (isDemoDesignerAccount(user?.email)) e.currentTarget.src = AAROHI_PROFILE_IMAGE; else e.currentTarget.remove(); }} />
              : <div role="img" aria-label={`${designer.name} has not added a profile photo`} style={{ width: 76, height: 76, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, background: '#F3F0FA', color: '#7043C5', fontSize: '1.4rem', fontWeight: 700 }}>{(designer.name || 'D').trim().charAt(0).toUpperCase()}</div>}
            <div><h2>{designer.name} <BadgeCheck size={16} /></h2><p>{designer.title}</p><span><MapPin size={13} /> {designer.location} · {designer.serviceRadius}</span><span><Briefcase size={13} /> {designer.experience} experience</span><span><Star size={13} fill="currentColor" /> {averageRating}/5 <small>({dashboardReviews.length} reviews)</small></span></div>
          </div>
          {designer.bio && <p className="studio-profile__bio">{designer.bio}</p>}
          {selectedMalls.length > 0 && <div className="studio-profile__mall-list"><small>Available at</small>{selectedMalls.slice(0, 2).map((mall) => <span key={mall.id}><img src={storeImages[mall.id] || SAMPLE_DESIGNER_STORES[mall.id]?.image || '/images/boutique-interior-minimal.jpg'} alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/boutique-interior-minimal.jpg'; }} /><small>{storeNames[mall.id] || mall.name}</small></span>)}{selectedMalls.length > 2 && <b>+{selectedMalls.length - 2}</b>}</div>}
          <div className="studio-progress-label"><strong>Profile completion</strong><b>{designer.profileCompletion}%</b></div>
          <div className="studio-progress"><span style={{ width: `${designer.profileCompletion}%` }} /></div>
          <div className="studio-tags">{designer.specializations.slice(0, 3).map((item) => <span key={item}>{item}</span>)}</div>
          <SocialProfileLinks className="studio-social-links" accounts={savedProfile.socialAccounts} owner={designer.name} />
          <Link to="/designer/profile" className="studio-outline-button">Edit profile <ArrowRight size={14} /></Link>
        </article>

        <article className="studio-card studio-earnings">
          <div className="studio-card__heading"><div><span className="studio-kicker">PAYMENTS</span><h2>Verified earnings</h2></div><span className="studio-period">All bookings</span></div>
          <div className="studio-earnings__total">{money(verifiedEarnings)}</div>
          <p className="studio-muted">Totals include payments verified and recorded against your bookings.</p>
          <p className="studio-muted">Monthly history and payout trends are not available yet.</p>
          <div className="studio-status"><span><i className={designer.isOnline ? 'online' : ''} />Studio status</span><button onClick={() => addToast('Studio availability can be updated in your availability settings.', 'info')}>{designer.isOnline ? 'Online · accepting bookings' : 'Offline'}</button></div>
        </article>

        <div className="studio-side-stack">
          <article className="studio-promo">
            <div className="studio-promo__copy"><span>YOUR STARTING PRICE</span><h2>Style starts at <strong>{money(designer.startingPrice)}</strong></h2><p>Set your packages and session rates in your services.</p><Link to="/designer/services">Manage package rates <ArrowRight size={14} /></Link></div>
            <img src="/images/promo-model.png" alt="Fashion model wearing a festive outfit" />
          </article>
          <article className="studio-card studio-portfolio">
            <div className="studio-card__heading"><div><span className="studio-kicker">YOUR LATEST WORK</span><h2>Portfolio highlights</h2></div><Link to="/designer/portfolio" aria-label="View portfolio"><ArrowRight size={16} /></Link></div>
            <div className="studio-portfolio__items">{photos.map((photo) => <Link to="/designer/portfolio" key={photo.title}><img src={photo.image} alt={photo.title} /><span>{photo.title}</span></Link>)}</div>
          </article>
        </div>
      </section>

      <section className="studio-card studio-malls" aria-label="Designer mall locations">
        <div className="studio-card__heading">
          <div><span className="studio-kicker">IN-PERSON STYLING</span><h2>Where clients can meet me</h2><p>{selectedMalls.length ? `${selectedMalls.length} mall location${selectedMalls.length === 1 ? '' : 's'} selected` : 'Choose the fashion malls where you are available.'}</p></div>
          <button className="studio-text-link studio-malls__edit" onClick={() => { setDraftMallIds(selectedMallIds); setIsEditingLocations((open) => !open); }}><Pencil size={13} />{isEditingLocations ? 'Close editor' : 'Edit locations'}</button>
        </div>
        {isEditingLocations && <div className="studio-malls__editor">
          {availableMalls.map((mall) => <label key={mall.id}><input type="checkbox" name="mallLocationId" value={mall.id} checked={draftMallIds.includes(mall.id)} onChange={() => setDraftMallIds((ids) => ids.includes(mall.id) ? ids.filter((id) => id !== mall.id) : [...ids, mall.id])} /><span><strong>{storeNames[mall.id] || 'Store name not set'}</strong><small>{mall.name} · {mall.address}</small></span></label>)}
          <div className="studio-malls__actions"><button type="button" className="studio-malls__cancel" onClick={() => { setDraftMallIds(selectedMallIds); setIsEditingLocations(false); }}>Cancel</button><button type="button" className="zorevi-btn zorevi-btn--primary" onClick={saveMallLocations}>Save locations</button></div>
        </div>}
        {selectedMalls.length ? <div className="studio-malls__grid">{selectedMalls.map((mall) => <article className="studio-mall-card" key={mall.id}><img src={storeImages[mall.id] || SAMPLE_DESIGNER_STORES[mall.id]?.image || '/images/boutique-interior-minimal.jpg'} alt={`${storeNames[mall.id] || 'Fashion'} boutique interior`} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/boutique-interior-minimal.jpg'; }} /><div><strong>{storeNames[mall.id] || 'Store name not set'}</strong><span><MapPin size={12} />{mall.name}</span><small>{mall.address} · {mall.fashionStores} fashion stores</small></div></article>)}</div> : !isEditingLocations && <div className="studio-malls__empty">No mall locations selected yet. Choose the places where clients can meet you.</div>}
      </section>

      <section className="studio-card studio-bookings" aria-label="Recent booking activity">
        <div className="studio-card__heading studio-bookings__heading"><div><span className="studio-kicker">KEEP THINGS MOVING</span><h2>Recent booking activity</h2><p>Stay up to date with your styling sessions and client requests.</p></div><Link to="/designer/bookings" className="studio-text-link">View all bookings <ArrowRight size={14} /></Link></div>
        <div className="studio-table-scroll"><table><thead><tr><th>Customer</th><th>Service</th><th>Date</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>
          {sharedBookings.slice(0, 5).map((booking) => <tr key={booking.id}><td><div className="studio-customer"><span>{(booking.customerName || 'Customer').split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><strong>{booking.customerName || 'Customer'}</strong></div></td><td>{booking.occasion || booking.service}</td><td>{booking.date} · {booking.time || booking.startTime}</td><td className="studio-amount">{money(booking.designerFee || booking.amount)}</td><td><span className={`studio-booking-status ${(booking.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{booking.status}</span></td><td><Link to="/designer/booking-requests" className="studio-row-link" aria-label={`View ${booking.customerName}'s booking`}><ArrowRight size={15} /></Link></td></tr>)}
        </tbody></table></div>
      </section>

      <section className="studio-trust" aria-label="Platform benefits">
        <div><span><ShieldCheck size={19} /></span><p><strong>Verified designer</strong><small>Trusted by clients</small></p></div>
        <div><span><LockKeyhole size={18} /></span><p><strong>Secure payments</strong><small>Protected transactions</small></p></div>
        <div><span><Heart size={18} /></span><p><strong>Loved by customers</strong><small>{averageRating}/5 from {dashboardReviews.length} reviews</small></p></div>
        <Link to="/designer/booking-requests"><span><Users size={18} /></span><p><strong>Ready for your next booking?</strong><small>Review new client requests</small></p><ArrowRight size={16} /></Link>
      </section>
    </div>
  );
}
