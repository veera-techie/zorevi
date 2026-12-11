import { useCallback, useEffect, useState } from 'react';
import { Building2, Check, FileText, Plus, Tag, Trash2, X } from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import Modal from '../../../components/common/Modal';
import './AdminStyles.css';

const OFFER_INITIAL = {
  partnerName: '',
  partnerType: 'FASHION_BRAND',
  hubId: '',
  city: 'Hyderabad',
  brandLogoText: '',
  imagePath: '/assets/images/promo-offer-1.jpg',
  stylistAvailable: true,
  stylistTimings: '11:00 AM – 5:00 PM',
  offerHeadline: '',
  offerDescription: '',
  couponCode: '',
  discountLabel: '',
  freeStylistSession: false,
  applicableBrandsText: '',
  validFrom: new Date().toISOString().slice(0, 10),
  validUntil: '2027-12-31',
  active: true,
};

export default function AdminPartners() {
  const { addToast } = useApp();
  const [tab, setTab] = useState('applications');
  const [applications, setApplications] = useState([]);
  const [offers, setOffers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState(null);
  const [offerForm, setOfferForm] = useState(OFFER_INITIAL);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, offersRes, hubsRes] = await Promise.all([
        apiClient.get('/admin/partners/applications'),
        apiClient.get('/admin/partners/offers'),
        apiClient.get('/admin/catalog/hubs'),
      ]);
      const apps = Array.isArray(appsRes.data) ? appsRes.data : [];
      setApplications(apps);
      setSelectedApp((curr) => apps.find((a) => a.applicationId === curr?.applicationId) || apps[0] || null);
      setOffers(Array.isArray(offersRes.data) ? offersRes.data : []);
      setHubs(Array.isArray(hubsRes.data) ? hubsRes.data : []);
    } catch (error) {
      addToast(error.message || 'Could not load partner data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleReview = async (decision) => {
    if (!selectedApp) return;
    setBusy(true);
    try {
      await apiClient.post(`/admin/partners/applications/${encodeURIComponent(selectedApp.applicationId)}/review`, {
        decision,
        note: reviewNote,
      });
      addToast(`Partner application ${decision.toLowerCase()} updated.`, 'success');
      setReviewNote('');
      await loadAll();
    } catch (error) {
      addToast(error.message || 'Could not review partner application.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openCreateOffer = () => {
    setEditingOfferId(null);
    setOfferForm(OFFER_INITIAL);
    setOfferModalOpen(true);
  };

  const openEditOffer = (offer) => {
    setEditingOfferId(offer.id);
    setOfferForm({
      partnerName: offer.partnerName || '',
      partnerType: offer.partnerType || 'FASHION_BRAND',
      hubId: offer.hubId || '',
      city: offer.city || 'Hyderabad',
      brandLogoText: offer.brandLogoText || offer.partnerName || '',
      imagePath: offer.imagePath || '/assets/images/promo-offer-1.jpg',
      stylistAvailable: offer.stylistAvailable !== false,
      stylistTimings: offer.stylistTimings || '',
      offerHeadline: offer.offerHeadline || '',
      offerDescription: offer.offerDescription || '',
      couponCode: offer.couponCode || '',
      discountLabel: offer.discountLabel || '',
      freeStylistSession: Boolean(offer.freeStylistSession),
      applicableBrandsText: Array.isArray(offer.applicableBrands) ? offer.applicableBrands.join(', ') : '',
      validFrom: offer.validFrom || new Date().toISOString().slice(0, 10),
      validUntil: offer.validUntil || '2027-12-31',
      active: offer.active !== false,
    });
    setOfferModalOpen(true);
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      partnerName: offerForm.partnerName,
      partnerType: offerForm.partnerType,
      hubId: offerForm.hubId || null,
      city: offerForm.city,
      brandLogoText: offerForm.brandLogoText || offerForm.partnerName,
      imagePath: offerForm.imagePath,
      stylistAvailable: offerForm.stylistAvailable,
      stylistTimings: offerForm.stylistTimings,
      offerHeadline: offerForm.offerHeadline,
      offerDescription: offerForm.offerDescription,
      couponCode: offerForm.couponCode,
      discountLabel: offerForm.discountLabel,
      freeStylistSession: offerForm.freeStylistSession,
      applicableBrands: offerForm.applicableBrandsText.split(',').map((s) => s.trim()).filter(Boolean),
      validFrom: offerForm.validFrom,
      validUntil: offerForm.validUntil,
      active: offerForm.active,
    };
    try {
      if (editingOfferId) {
        await apiClient.put(`/admin/partners/offers/${encodeURIComponent(editingOfferId)}`, payload);
        addToast('Partner offer updated.', 'success');
      } else {
        await apiClient.post('/admin/partners/offers', payload);
        addToast('Partner offer published.', 'success');
      }
      setOfferModalOpen(false);
      await loadAll();
    } catch (error) {
      addToast(error.message || 'Could not save partner offer.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOffer = async (id) => {
    try {
      await apiClient.delete(`/admin/partners/offers/${encodeURIComponent(id)}`);
      addToast('Partner offer deleted.', 'info');
      await loadAll();
    } catch (error) {
      addToast(error.message || 'Could not delete offer.', 'error');
    }
  };

  return (
    <div className="zorevi-admin-dash">
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Partner Applications &amp; Store Offers</h1>
          <p className="zorevi-admin-dash__sub">
            Review mall/brand partnership requests and publish verified promotions and coupons.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`zorevi-btn zorevi-btn--sm ${tab === 'applications' ? 'zorevi-btn--primary' : 'zorevi-btn--outline'}`}
            onClick={() => setTab('applications')}
          >
            <Building2 size={15} /> Applications ({applications.length})
          </button>
          <button
            type="button"
            className={`zorevi-btn zorevi-btn--sm ${tab === 'offers' ? 'zorevi-btn--primary' : 'zorevi-btn--outline'}`}
            onClick={() => setTab('offers')}
          >
            <Tag size={15} /> Partner Offers ({offers.length})
          </button>
          {tab === 'offers' && (
            <button type="button" className="zorevi-btn zorevi-btn--sm zorevi-btn--primary" onClick={openCreateOffer}>
              <Plus size={15} /> New Offer
            </button>
          )}
        </div>
      </div>

      {loading && <p role="status">Loading partner management data…</p>}

      {!loading && tab === 'applications' && (
        <div className="zorevi-admin-verif-grid">
          <div className="zorevi-admin-card" style={{ padding: '16px' }}>
            <div className="zorevi-admin-table-wrap">
              <table className="zorevi-admin-table">
                <thead>
                  <tr>
                    <th>Partner</th>
                    <th>Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.length === 0 && (
                    <tr><td colSpan="3">No partnership applications submitted yet.</td></tr>
                  )}
                  {applications.map((app) => (
                    <tr
                      key={app.applicationId}
                      onClick={() => setSelectedApp(app)}
                      style={{
                        cursor: 'pointer',
                        background: selectedApp?.applicationId === app.applicationId ? '#FAF5FF' : 'transparent',
                      }}
                    >
                      <td>
                        <strong>{app.businessName}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{app.city} &middot; {app.applicationId}</div>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>{app.businessType.replace('_', ' ')}</td>
                      <td><span style={{ fontSize: '0.74rem', fontWeight: 700 }}>{app.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="zorevi-admin-card">
            {!selectedApp ? (
              <p>Select a partnership application to review.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7C3AED' }}>{selectedApp.applicationId}</span>
                  <h2 style={{ margin: '4px 0', color: '#1E1B4B' }}>{selectedApp.businessName}</h2>
                  <p style={{ fontSize: '0.86rem', color: '#6B7280' }}>
                    {selectedApp.businessType.replace('_', ' ')} &middot; {selectedApp.city} &middot; Status: <strong>{selectedApp.status}</strong>
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.85rem' }}>
                  <div><strong>Contact:</strong> {selectedApp.contactPerson}</div>
                  <div><strong>Email:</strong> {selectedApp.businessEmail}</div>
                  <div><strong>Mobile:</strong> {selectedApp.mobileNumber}</div>
                  <div><strong>Stylist Timings:</strong> {selectedApp.stylistTimings || '—'}</div>
                </div>

                <div style={{ fontSize: '0.85rem' }}>
                  <strong>Address:</strong> {selectedApp.businessAddress}
                </div>
                <div style={{ fontSize: '0.85rem' }}>
                  <strong>Requirements:</strong> {selectedApp.requirements}
                </div>
                {selectedApp.proposedOfferSummary && (
                  <div style={{ fontSize: '0.85rem' }}>
                    <strong>Proposed Offer:</strong> {selectedApp.proposedOfferSummary}
                  </div>
                )}

                {selectedApp.attachments?.length > 0 && (
                  <div>
                    <strong style={{ fontSize: '0.84rem' }}>Supporting Documents:</strong>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                      {selectedApp.attachments.map((file) => (
                        <a
                          key={file}
                          href={`/api/admin/partners/applications/${encodeURIComponent(selectedApp.applicationId)}/documents/${encodeURIComponent(file)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="zorevi-btn zorevi-btn--outline zorevi-btn--sm"
                        >
                          <FileText size={13} /> {file}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="partner-review-note" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>
                    Admin Review Note
                  </label>
                  <textarea
                    id="partner-review-note"
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Optional note visible to applicant when tracking status..."
                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm" disabled={busy} onClick={() => handleReview('APPROVE')}>
                    <Check size={14} /> Approve
                  </button>
                  <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" disabled={busy} onClick={() => handleReview('IN_REVIEW')}>
                    Mark In Review
                  </button>
                  <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" disabled={busy} onClick={() => handleReview('REQUEST_CHANGES')}>
                    Request Changes
                  </button>
                  <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" style={{ color: '#EF4444' }} disabled={busy} onClick={() => handleReview('REJECT')}>
                    <X size={14} /> Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && tab === 'offers' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '18px' }}>
          {offers.map((offer) => (
            <div key={offer.id} className="zorevi-admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#1E1B4B', fontSize: '1.05rem' }}>{offer.partnerName}</strong>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '999px', background: offer.active ? '#ECFDF5' : '#F3F4F6', color: offer.active ? '#059669' : '#6B7280' }}>
                  {offer.active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#6D28D9' }}>{offer.offerHeadline}</div>
              <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>
                {offer.city} {offer.hubName ? `· ${offer.hubName}` : ''} &middot; Code: <strong>{offer.couponCode || 'None'}</strong>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>Valid until: {offer.validUntil}</div>
              <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={() => openEditOffer(offer)}>
                  Edit
                </button>
                <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" style={{ color: '#EF4444' }} onClick={() => handleDeleteOffer(offer.id)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={offerModalOpen} onClose={() => setOfferModalOpen(false)} title={editingOfferId ? 'Edit Partner Offer' : 'Publish Partner Offer'}>
        <form onSubmit={handleSaveOffer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Partner Name *
              <input required value={offerForm.partnerName} onChange={(e) => setOfferForm({ ...offerForm, partnerName: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Partner Type
              <select value={offerForm.partnerType} onChange={(e) => setOfferForm({ ...offerForm, partnerType: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                <option value="FASHION_BRAND">Fashion Brand</option>
                <option value="SHOPPING_MALL">Shopping Mall</option>
                <option value="RETAIL_STORE">Retail Store</option>
              </select>
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>City *
              <input required value={offerForm.city} onChange={(e) => setOfferForm({ ...offerForm, city: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Linked Shopping Destination
              <select value={offerForm.hubId} onChange={(e) => setOfferForm({ ...offerForm, hubId: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                <option value="">City-wide (No specific hub)</option>
                {hubs.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.city})</option>)}
              </select>
            </label>
          </div>

          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Offer Headline *
            <input required value={offerForm.offerHeadline} onChange={(e) => setOfferForm({ ...offerForm, offerHeadline: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Coupon Code
              <input value={offerForm.couponCode} onChange={(e) => setOfferForm({ ...offerForm, couponCode: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Discount Label
              <input value={offerForm.discountLabel} onChange={(e) => setOfferForm({ ...offerForm, discountLabel: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Stylist Timings
              <input value={offerForm.stylistTimings} onChange={(e) => setOfferForm({ ...offerForm, stylistTimings: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Valid Until *
              <input type="date" required value={offerForm.validUntil} onChange={(e) => setOfferForm({ ...offerForm, validUntil: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            </label>
          </div>

          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Description
            <textarea rows={2} value={offerForm.offerDescription} onChange={(e) => setOfferForm({ ...offerForm, offerDescription: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
            <input type="checkbox" checked={offerForm.active} onChange={(e) => setOfferForm({ ...offerForm, active: e.target.checked })} />
            Active &amp; visible to shoppers
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setOfferModalOpen(false)}>Cancel</button>
            <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={busy}>Save Offer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
