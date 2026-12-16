import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, Banknote, CalendarDays, Camera,
  CheckCircle2, Clock3, Eye, Heart, LockKeyhole, MapPin, MessageCircle,
  PackagePlus, Pencil, ShieldCheck, Sparkles, Star, TrendingUp, Users,
} from 'lucide-react';
import { mockDesigners, mockMalls } from '../../../services/mockData';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import { normalizeBookingStatusKey } from '../../../utils';
import GlobalProfileImage from '../../../components/common/GlobalProfileImage';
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

function SpotlightCard({ className = '', children }) {
  const trackPointer = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--spotlight-x', `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty('--spotlight-y', `${event.clientY - bounds.top}px`);
  };

  return (
    <article className={`studio-spotlight ${className}`} onPointerMove={trackPointer}>
      {children}
    </article>
  );
}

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
    apiClient.get('/personal-stylist/profile').then(({ data }) => {
      if (!active) return;
      const profile = {
        ...loadSavedProfile(), id: data.userId, designerCode: data.personalStylistCode || data.designerCode,
        name: data.displayName || user?.name || 'Personal Stylist', title: data.title || '',
        location: data.city || '', serviceRadius: data.serviceRadius || '', experience: data.experience || '', bio: data.bio || '',
        startingPrice: Number(data.startingPrice || 0), specializations: data.specializations || [],
        socialAccounts: data.socialAccounts || {}, profileImagePath: data.profileImagePath || null,
      };
      setSavedProfile(profile);
      try { localStorage.setItem('zorevi-designer-profile', JSON.stringify(profile)); } catch { /* The API response remains in component state. */ }
    }).catch((error) => addToast(error.message || 'Could not load your personal stylist profile.', 'error'));
    apiClient.get('/personal-stylist/reviews').then(({ data }) => { if (active && Array.isArray(data)) setDashboardReviews(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load your review summary.', 'error'); });
    return () => { active = false; };
  }, [addToast, user?.id, user?.name]);
  useEffect(() => {
    let active = true;
    apiClient.get('/personal-stylist/profile/locations').then(({ data }) => {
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
  const designer = { ...mockDesigners[0], ...savedProfile, id: user?.id || savedProfile.id, name: savedProfile.name || user?.name || 'Personal Stylist' };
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
      await apiClient.put('/personal-stylist/profile/locations', {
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
  const profileCompletion = Math.min(100, Math.max(0, Number(designer.profileCompletion) || 0));
  const topServices = Object.values(sharedBookings.reduce((totals, booking) => {
    const name = booking.service || booking.occasion || 'Styling session';
    totals[name] = totals[name] || { name, amount: 0, count: 0 };
    totals[name].amount += Number(booking.designerFee || booking.amount || 0);
    totals[name].count += 1;
    return totals;
  }, {})).sort((first, second) => second.amount - first.amount).slice(0, 3);
  const earningsHistory = sharedBookings
    .map((booking) => ({
      date: booking.date || booking.createdAt || '',
      paid: Number(booking.paidAdvanceAmount || 0) + Number(booking.paidBalanceAmount || 0),
    }))
    .filter((booking) => booking.paid > 0)
    .sort((first, second) => new Date(first.date) - new Date(second.date));
  let runningEarnings = 0;
  const trendValues = [0, ...earningsHistory.map((booking) => {
    runningEarnings += booking.paid;
    return runningEarnings;
  })];
  const trendMaximum = Math.max(...trendValues, 1);
  const trendPoints = trendValues.map((value, index) => {
    const x = trendValues.length === 1 ? 0 : (index / (trendValues.length - 1)) * 100;
    const y = 42 - (value / trendMaximum) * 36;
    return `${x},${y}`;
  }).join(' ');

  const metrics = [
    { label: 'Pending', value: String(pendingRequests.length).padStart(2, '0'), note: `${awaitingAdvance.length} awaiting advance`, icon: CalendarDays },
    { label: 'Upcoming', value: String(upcomingBookings.length).padStart(2, '0'), note: 'Confirmed sessions', icon: Clock3 },
    { label: 'Completed', value: String(completedBookings.length).padStart(2, '0'), note: 'Finished sessions', icon: CheckCircle2 },
    { label: 'Earnings', value: money(verifiedEarnings), note: 'Verified payments', icon: Banknote },
    { label: 'Rating', value: `${averageRating}/5`, rating: true, icon: Star },
    { label: 'Views', value: Number.isFinite(Number(savedProfile.profileViews)) ? Number(savedProfile.profileViews).toLocaleString('en-IN') : '—', note: savedProfile.profileViews ? 'Profile views' : 'Not tracked yet', icon: Eye },
  ];

  return (
    <div className="zorevi-designer-dash">
      <div className="studio-atmosphere" aria-hidden="true">
        <span className="studio-bubble studio-bubble--one" />
        <span className="studio-bubble studio-bubble--two" />
        <span className="studio-bubble studio-bubble--three" />
        <span className="studio-sparkle studio-sparkle--one">✦</span>
        <span className="studio-sparkle studio-sparkle--two">✧</span>
        <span className="studio-sparkle studio-sparkle--three">✦</span>
        <span className="studio-sparkle studio-sparkle--four">✧</span>
      </div>
      <section className="studio-hero" aria-label="Welcome banner">
        <div className="studio-hero__copy">
          <span className="studio-eyebrow">YOUR CREATIVE MAGIC <Sparkles size={13} /></span>
          <h1>Welcome back, {designer.name.split(' ')[0]}!</h1>
          <p>Design dreams <i>•</i> Style clients <i>•</i> Grow earnings</p>
          <div className="studio-hero__actions">
            <Link to="/personal-stylist/services" className="studio-hero__button">Manage Services <ArrowRight size={15} /></Link>
            <Link to="/personal-stylist/messages" className="studio-hero__button studio-hero__button--glass"><MessageCircle size={15} /> View Messages</Link>
          </div>
        </div>
        <img src="/images/designer.webp" alt="Stylists at work in a fashion studio" />
      </section>

      <section className="studio-metrics" aria-label="Performance metrics">
        {metrics.map(({ label, value, note, rating, icon: Icon }) => (
          <SpotlightCard className="studio-metric" key={label}>
            <div className="studio-metric__top"><span className="studio-icon"><Icon size={17} /></span>
              <span className="studio-metric__spark" aria-hidden="true"><TrendingUp size={13} /></span>
            </div>
            <span className="studio-metric__label">{label}</span>
            <strong className="studio-metric__value">{value}</strong>
            {rating ? <span className="studio-stars" aria-label={`${averageRating} out of 5 stars`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={11} fill="currentColor" />)}</span> : note && <span className="studio-metric__note">{note}</span>}
          </SpotlightCard>
        ))}
      </section>

      <section className="studio-workspace" aria-label="Stylist workspace">
        <SpotlightCard className="studio-card studio-profile studio-workspace__profile">
          <div className="studio-section-title"><div><span className="studio-kicker">YOUR STUDIO</span><h2>Profile & quick actions <Sparkles size={15} /></h2></div><Link to="/personal-stylist/profile" aria-label="Edit profile"><ArrowRight size={16} /></Link></div>
          <div className="studio-profile__identity">
            <GlobalProfileImage
              userId={user?.id}
              srcHint={profilePhoto}
              fallbackImage={isDemoDesignerAccount(user?.email) ? AAROHI_PROFILE_IMAGE : '/images/aarohi-portrait.png'}
              alt={designer.name}
            />
            <div><h2>{designer.name} <BadgeCheck size={16} /></h2><p>{designer.title || 'Personal Stylist'}</p><span><MapPin size={13} /> {designer.location || 'Location not set'}</span><span><Star size={13} fill="currentColor" /> {averageRating}/5 <small>({dashboardReviews.length} reviews)</small></span></div>
          </div>
          <div className="studio-profile__tags">
            {designer.specializations.slice(0, 3).map((item) => <span key={item}>{item}</span>)}
            {designer.isVerified && <span className="is-verified"><ShieldCheck size={12} /> Verified Pro</span>}
          </div>
          <div className="studio-profile__availability"><i className={designer.isOnline ? 'online' : ''} />{designer.isOnline ? 'Available for bookings' : 'Currently unavailable'}{selectedMalls.length > 0 && <small>{selectedMalls.length} studio location{selectedMalls.length === 1 ? '' : 's'}</small>}</div>
          {designer.bio && <p className="studio-profile__bio">{designer.bio}</p>}
          <div className="studio-progress-label"><strong>Profile completion</strong><b>{profileCompletion}%</b></div>
          <div className="studio-progress"><span style={{ width: `${profileCompletion}%` }} /></div>
          <div className="studio-quick-actions">
            <Link to="/personal-stylist/messages"><MessageCircle size={14} /> Open client chats</Link>
            <Link to="/personal-stylist/portfolio"><Camera size={14} /> Update portfolio</Link>
          </div>
          <SocialProfileLinks className="studio-social-links" accounts={savedProfile.socialAccounts} owner={designer.name} />
        </SpotlightCard>

        <SpotlightCard className="studio-card studio-requests">
          <div className="studio-section-title"><div><span className="studio-kicker">CLIENT CONNECTIONS</span><h2>Live client requests <Sparkles size={15} /></h2></div><Link to="/personal-stylist/booking-requests" aria-label="View all client requests"><ArrowRight size={16} /></Link></div>
          {pendingRequests.length ? <div className="studio-request-list">
            {pendingRequests.slice(0, 3).map((booking) => (
              <Link to="/personal-stylist/booking-requests" className="studio-request" key={booking.id}>
                <GlobalProfileImage
                  userId={booking.customerId}
                  srcHint={booking.customerAvatar}
                  fallbackImage="/images/customer-praveen.png"
                  alt={booking.customerName || 'Client'}
                  className="studio-request__avatar"
                  style={{ objectFit: 'cover' }}
                />
                <span className="studio-request__details"><strong>{booking.customerName || 'New client'}</strong><small>{booking.occasion || booking.service || 'Styling request'}</small><small>{booking.date || 'Date to be confirmed'}{booking.time || booking.startTime ? ` · ${booking.time || booking.startTime}` : ''}</small></span>
                <span className="studio-request__amount">{money(booking.designerFee || booking.amount)}<small>requested</small></span>
                <ArrowRight size={15} />
              </Link>
            ))}
          </div> : <div className="studio-empty-state"><CalendarDays size={21} /><p>No new client requests just yet.</p><span>New inquiries will appear here when they arrive.</span></div>}
          <div className="studio-rating-strip"><Star size={15} fill="currentColor" /><strong>{averageRating}/5</strong><span>from {dashboardReviews.length} client reviews</span><Link to="/personal-stylist/reviews">View reviews</Link></div>
        </SpotlightCard>

        <SpotlightCard className="studio-card studio-boosters">
          <div className="studio-section-title"><div><span className="studio-kicker">GROW YOUR STUDIO</span><h2>Earning boosters <Sparkles size={15} /></h2></div><Banknote size={19} /></div>
          <div className="studio-boosters__balance"><span>Verified earnings</span><strong>{money(verifiedEarnings)}</strong><small>Payments confirmed against your bookings</small></div>
          <div className="studio-boosters__progress"><div><strong>Studio profile</strong><span>{profileCompletion}% complete</span></div><div className="studio-progress"><span style={{ width: `${profileCompletion}%` }} /></div></div>
          <div className="studio-top-services">
            <div className="studio-subheading"><strong>Top services</strong><Link to="/personal-stylist/services">Manage <ArrowRight size={12} /></Link></div>
            {topServices.length ? topServices.map((service) => <div className="studio-service-row" key={service.name}><span>{service.name}<small>{service.count} booking{service.count === 1 ? '' : 's'}</small></span><strong>{money(service.amount)}</strong></div>) : <p className="studio-muted">Service activity will appear here as bookings come in.</p>}
          </div>
          <div className="studio-earnings-trend">
            <div><span>Earnings trend</span><strong>{money(verifiedEarnings)}</strong></div>
            {earningsHistory.length ? <svg viewBox="0 0 100 46" preserveAspectRatio="none" role="img" aria-label="Cumulative verified earnings trend"><polyline points={trendPoints} /></svg> : <span className="studio-earnings-trend__empty">Your trend will appear as payments are recorded.</span>}
          </div>
          <Link to="/personal-stylist/services" className="studio-create-package"><PackagePlus size={14} /> Create a package <ArrowRight size={14} /></Link>
        </SpotlightCard>
      </section>

      <section className="studio-card studio-malls" aria-label="Personal Stylist mall locations">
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
        <div className="studio-card__heading studio-bookings__heading"><div><span className="studio-kicker">KEEP THINGS MOVING</span><h2>Recent booking activity</h2><p>Stay up to date with your styling sessions and client requests.</p></div><Link to="/personal-stylist/bookings" className="studio-text-link">View all bookings <ArrowRight size={14} /></Link></div>
        <div className="studio-table-scroll"><table><thead><tr><th>Customer</th><th>Service</th><th>Date</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>
          {sharedBookings.slice(0, 5).map((booking) => <tr key={booking.id}><td><div className="studio-customer"><span>{(booking.customerName || 'Customer').split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><strong>{booking.customerName || 'Customer'}</strong></div></td><td>{booking.occasion || booking.service}</td><td>{booking.date} · {booking.time || booking.startTime}</td><td className="studio-amount">{money(booking.designerFee || booking.amount)}</td><td><span className={`studio-booking-status ${(booking.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{booking.status}</span></td><td><Link to="/personal-stylist/booking-requests" className="studio-row-link" aria-label={`View ${booking.customerName}'s booking`}><ArrowRight size={15} /></Link></td></tr>)}
        </tbody></table></div>
      </section>

      <section className="studio-trust" aria-label="Platform benefits">
        <div><span><ShieldCheck size={19} /></span><p><strong>Verified personal stylist</strong><small>Trusted by clients</small></p></div>
        <div><span><LockKeyhole size={18} /></span><p><strong>Secure payments</strong><small>Protected transactions</small></p></div>
        <div><span><Heart size={18} /></span><p><strong>Loved by customers</strong><small>{averageRating}/5 from {dashboardReviews.length} reviews</small></p></div>
        <Link to="/personal-stylist/booking-requests"><span><Users size={18} /></span><p><strong>Ready for your next booking?</strong><small>Review new client requests</small></p><ArrowRight size={16} /></Link>
      </section>
    </div>
  );
}
