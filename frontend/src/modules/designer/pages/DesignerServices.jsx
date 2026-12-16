import { useEffect, useRef, useState } from 'react';
import {
  Scissors, Sparkles, Clock, MapPin, Plus,
  Check, CheckCircle2, Edit2
} from 'lucide-react';
import Modal from '../../../components/common/Modal';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import './DesignerServices.css';

const formatDuration = (minutes) => minutes % 60 === 0
  ? `${minutes / 60} hour${minutes / 60 === 1 ? '' : 's'}`
  : `${minutes} minutes`;

const parseDurationMinutes = (value) => {
  const text = String(value || '').trim().toLowerCase();
  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/);
  const minutes = text.match(/(\d+)\s*(?:minutes?|mins?)/);
  if (hours) return Math.max(1, Math.round(Number(hours[1]) * 60));
  if (minutes) return Math.max(1, Number(minutes[1]));
  const numeric = Number(text);
  return Number.isFinite(numeric) && numeric > 0 ? Math.round(numeric) : 120;
};

const mapService = (service) => ({
  ...service,
  basePrice: service.price,
  duration: formatDuration(service.durationMinutes),
  category: service.categoryName,
  isActive: service.active,
});

const titleCase = (value) => String(value || '')
  .toLowerCase()
  .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());

export default function DesignerServices() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLoading, setRateLoading] = useState(true);
  const [rateSaving, setRateSaving] = useState(false);
  const [rateEditing, setRateEditing] = useState(false);
  const [rateDraft, setRateDraft] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState(1499);
  const [newServiceDuration, setNewServiceDuration] = useState('2 hours');
  const [newServiceCategory, setNewServiceCategory] = useState('Personal Styling');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const submissionInProgress = useRef(false);
  const { addToast } = useApp();

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/personal-stylist/catalog/services'), apiClient.get('/catalog/categories')])
      .then(([serviceResponse, categoryResponse]) => {
        if (!active) return;
        setServices((serviceResponse.data || []).map(mapService));
        setCategories(categoryResponse.data || []);
      })
      .catch((error) => { if (active) addToast(error.message || 'Could not load your services.', 'error'); })
      .finally(() => { if (active) setLoading(false); });
    apiClient.get('/personal-stylist/profile')
      .then(({ data }) => {
        if (active) setProfile(data);
      })
      .catch((error) => { if (active) addToast(error.message || 'Could not load your starting rate.', 'error'); })
      .finally(() => { if (active) setRateLoading(false); });
    return () => { active = false; };
  }, []);

  const beginRateEdit = () => {
    const startingPrice = Number(profile?.startingPrice);
    setRateDraft(Number.isFinite(startingPrice) && startingPrice > 0 ? String(startingPrice) : '');
    setRateEditing(true);
  };

  const saveStartingRate = async (event) => {
    event.preventDefault();
    const startingPrice = Number(rateDraft);
    if (!rateDraft.trim() || !Number.isFinite(startingPrice) || startingPrice < 0) {
      addToast('Enter a valid starting rate.', 'error');
      return;
    }

    setRateSaving(true);
    try {
      const response = await apiClient.put('/personal-stylist/profile', {
        displayName: profile.displayName,
        title: profile.title,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        serviceRadius: profile.serviceRadius || null,
        experience: profile.experience,
        bio: profile.bio || null,
        skills: profile.skills || [],
        specializations: profile.specializations || [],
        startingPrice,
        portfolioLink: profile.portfolioLink || null,
        socialAccounts: profile.socialAccounts || {},
      });
      setProfile(response.data);
      setRateEditing(false);
      addToast('Your starting rate has been updated.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not update your starting rate.', 'error');
    } finally {
      setRateSaving(false);
    }
  };

  const saveService = async (service, updates = {}) => {
    const next = { ...service, ...updates };
    const category = categories.find((item) => item.name === next.category);
    const payload = {
      name: next.name,
      categoryId: category?.id || null,
      categoryName: next.category,
      description: next.description || null,
      price: Number(next.basePrice),
      durationMinutes: next.durationMinutes || parseDurationMinutes(next.duration),
      active: next.isActive,
    };
    const response = service.id
      ? await apiClient.put(`/personal-stylist/catalog/services/${service.id}`, payload)
      : await apiClient.post('/personal-stylist/catalog/services', payload);
    return mapService(response.data);
  };

  const toggleServiceActive = async (service) => {
    setSaving(true);
    try {
      const saved = await saveService(service, { isActive: !service.isActive });
      setServices((prev) => prev.map((item) => item.id === service.id ? saved : item));
      addToast('Service visibility updated.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not update service visibility.', 'error');
    } finally { setSaving(false); }
  };

  const openNewService = () => {
    setEditingService(null);
    setNewServiceName('');
    setNewServicePrice(1499);
    setNewServiceDuration('2 hours');
    setNewServiceCategory('Personal Styling');
    setNewServiceDesc('');
    setIsAddModalOpen(true);
  };

  const openServiceEditor = (service) => {
    setEditingService(service);
    setNewServiceName(service.name);
    setNewServicePrice(service.basePrice);
    setNewServiceDuration(service.duration);
    setNewServiceCategory(service.category || 'Personal Styling');
    setNewServiceDesc(service.description || '');
    setIsAddModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (submissionInProgress.current || !newServiceName.trim()) return;

    const serviceDetails = { name: newServiceName.trim(), basePrice: Number(newServicePrice), duration: newServiceDuration, durationMinutes: parseDurationMinutes(newServiceDuration), category: newServiceCategory, description: newServiceDesc.trim() || 'Custom fashion consultation and styling service.', isActive: editingService?.isActive ?? true };
    submissionInProgress.current = true;
    setIsSubmitting(true);
    try {
      const saved = await saveService(editingService || {}, serviceDetails);
      setServices((current) => editingService ? current.map((service) => service.id === editingService.id ? saved : service) : [saved, ...current]);
      addToast(editingService ? `${newServiceName} updated successfully.` : 'New service published to your profile.', 'success');
      setIsAddModalOpen(false);
      setEditingService(null);
    } catch (error) {
      addToast(error.message || 'Could not save service.', 'error');
    } finally {
      submissionInProgress.current = false;
      setIsSubmitting(false);
    }
  };

  const startingPrice = Number(profile?.startingPrice);
  const startingPriceLabel = Number.isFinite(startingPrice) && startingPrice > 0
    ? startingPrice.toLocaleString('en-IN')
    : '****';

  return (
    <div style={{ width: '100%', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span style={{ display: 'inline-block', fontSize: '0.68rem', color: '#7C3AED', fontWeight: '700', letterSpacing: '0.12em', marginBottom: '6px' }}>
            PERSONAL STYLIST STUDIO
          </span>
          <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
            Your Styling Menu &amp; Rates
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
            Build your styling packages and set rates clients will love.
          </p>
        </div>

        <button
          className="designer-create-package-button"
          onClick={openNewService}
          disabled={loading || saving}
        >
          <span className="designer-create-package-button__icon" aria-hidden="true"><Plus size={18} /></span>
          <span>Create Package</span>
        </button>
      </div>

      {/* Base rate and custom quote details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', marginBottom: '28px' }}>
        {/* Base rate card */}
        <div style={{ background: 'linear-gradient(135deg, #FAF5FF 0%, #EDE9FE 100%)', borderRadius: '24px', border: '1px solid #E9D5FF', padding: '28px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <span style={{ fontSize: '0.72rem', color: '#7C3AED', fontWeight: '700', letterSpacing: '0.1em' }}>
              YOUR BASE RATE
            </span>
            {!rateEditing && (
              <button
                type="button"
                onClick={beginRateEdit}
                disabled={rateLoading || !profile}
                style={{ border: 0, padding: '6px 10px', borderRadius: '999px', background: '#FFFFFF', color: '#6D28D9', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}
              >
                <Edit2 size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />Edit Rate
              </button>
            )}
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: '#1E1B4B', margin: '12px 0 4px' }}>
            Starting from ₹{startingPriceLabel}
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#6B7280', margin: '0 0 10px' }}>
            Base session (2 Hours) • Shown to clients as your entry price
          </p>
          {rateEditing && (
            <form onSubmit={saveStartingRate} style={{ margin: '0 0 14px' }}>
              <label htmlFor="designer-starting-rate" style={{ display: 'block', fontSize: '0.78rem', color: '#4B5563', marginBottom: '6px' }}>Starting price (₹)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  id="designer-starting-rate"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  className="zorevi-input"
                  placeholder="Enter your rate"
                  value={rateDraft}
                  onChange={(event) => setRateDraft(event.target.value)}
                  disabled={rateSaving}
                  required
                  style={{ maxWidth: '180px' }}
                />
                <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={rateSaving}>
                  {rateSaving ? 'Saving…' : 'Save Rate'}
                </button>
                <button type="button" className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm" disabled={rateSaving} onClick={() => setRateEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <ul style={{ fontSize: '0.85rem', color: '#4B5563', lineHeight: '1.8', listStyle: 'none', padding: 0, marginBottom: 0 }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#7C3AED" /> 1-on-1 Style Consultation
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#7C3AED" /> In-Store &amp; Mall Shopping
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#7C3AED" /> Curated Outfit Looks
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} color="#7C3AED" /> Custom Styling Plan
            </li>
          </ul>
        </div>

        {/* Custom quote details */}
        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={16} color="#7C3AED" /> How Custom Quotes Work
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.82rem', color: '#4B5563' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <Clock size={16} color="#7C3AED" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: '#1E1B4B', display: 'block' }}>Session Length</strong>
                <span>Quick 2-hour session, half-day, or full-day styling</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <Scissors size={16} color="#7C3AED" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: '#1E1B4B', display: 'block' }}>Styling Scope</strong>
                <span>Everyday wardrobe refresh vs. bridal &amp; festive trousseau</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <MapPin size={16} color="#7C3AED" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: '#1E1B4B', display: 'block' }}>Where We Meet</strong>
                <span>In-studio, mall shopping, or doorstep styling</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Services List matching screenshot */}
      <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '16px' }}>
        {loading ? 'Loading services…' : `Your Active Packages (${services.length})`}
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        {services.map((svc) => (
          <div
            key={svc.id}
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid #F3F4F6',
              padding: '20px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#1E1B4B', margin: 0, textTransform: 'capitalize' }}>{titleCase(svc.name)}</h4>
                <strong style={{ fontSize: '1.15rem', color: '#7C3AED' }}>₹{svc.basePrice}</strong>
              </div>

              <p style={{ fontSize: '0.82rem', color: '#6B7280', margin: '0 0 12px 0', lineHeight: '1.4' }}>
                {svc.description}
              </p>

              <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>Duration: {svc.duration}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #F3F4F6' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: svc.isActive ? '#059669' : '#9CA3AF', fontWeight: '600', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={svc.isActive}
                  disabled={saving}
                  onChange={() => toggleServiceActive(svc)}
                />
                <span>{svc.isActive ? 'Active' : 'Inactive'}</span>
              </label>

              <button
                className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm"
                onClick={() => openServiceEditor(svc)}
              >
                <Edit2 size={13} /> Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Service Modal */}
      {isAddModalOpen && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => { setIsAddModalOpen(false); setEditingService(null); }}
          title={editingService ? `Edit ${editingService.name}` : 'Create New Styling Service'}
          maxWidth="520px"
        >
          <form onSubmit={handleSaveService}>
            <div className="zorevi-auth-field">
              <label>Service Name *</label>
              <input
                type="text"
                className="zorevi-input"
                placeholder="e.g. Cocktail & Evening Gown Styling"
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="zorevi-auth-field">
                <label>Base Price (₹) *</label>
                <input
                  type="number"
                  className="zorevi-input"
                  value={newServicePrice}
                  onChange={(e) => setNewServicePrice(e.target.value)}
                  required
                />
              </div>

              <div className="zorevi-auth-field">
                <label>Duration</label>
                <input
                  type="text"
                  className="zorevi-input"
                  value={newServiceDuration}
                  onChange={(e) => setNewServiceDuration(e.target.value)}
                />
              </div>
            </div>

            <div className="zorevi-auth-field">
              <label>Service Category</label>
              <select className="zorevi-input" value={newServiceCategory} onChange={(e) => setNewServiceCategory(e.target.value)}>
                {(categories.length ? categories : [{ id: 'personal-styling', name: 'Personal Styling' }]).map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
              </select>
            </div>

            <div className="zorevi-auth-field">
              <label>Service Description</label>
              <textarea
                className="zorevi-textarea"
                rows="3"
                placeholder="What is included in this styling package?"
                value={newServiceDesc}
                onChange={(e) => setNewServiceDesc(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
              <button type="button" className="designer-service-cancel-button" onClick={() => { setIsAddModalOpen(false); setEditingService(null); }}>
                Cancel
              </button>
              <button type="submit" className="designer-service-submit-button" disabled={isSubmitting}>
                <Check size={16} aria-hidden="true" />
                {isSubmitting ? (editingService ? 'Saving…' : 'Publishing…') : editingService ? 'Save Changes' : 'Publish Service'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

