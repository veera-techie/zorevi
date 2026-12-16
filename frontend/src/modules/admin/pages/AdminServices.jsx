import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Tag,
  DollarSign,
  Percent,
  Layers,
  Save,
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { formatCurrency } from '../../../utils';
import { useApp } from '../../../context/AppContext';
import Badge from '../../../components/common/Badge';
import './AdminStyles.css';

const AdminServices = ({ initialTab }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useApp();

  const getInitialTab = () => {
    if (initialTab) return initialTab;
    const path = location.pathname;
    if (path.includes('/categories')) return 'categories';
    if (path.includes('/pricing')) return 'pricing';
    if (path.includes('/commissions')) return 'commissions';
    return 'services';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [initialTab, location.pathname]);

  // Pricing configuration state
  const [pricingConfig, setPricingConfig] = useState({
    defaultStartingPackage: 499,
    defaultDurationHours: 2,
    gstRate: 18,
    platformConvenienceFee: 0,
    cancellationWindowHours: 24,
    cancellationPenaltyPercent: 15
  });

  // Commission state (approved default: 5%)
  const [commissionConfig, setCommissionConfig] = useState({
    standardRate: 5,
    vipRate: 5,
    introductoryRate: 5,
    payoutCycle: 'WEEKLY_WEDNESDAY',
    minimumPayoutThreshold: 500
  });

  // Admin-configurable cancellation & tiered refund policy
  const [cancellationPolicy, setCancellationPolicy] = useState({
    gracePeriodMinutes: 10,
    normalCancellationHours: 24,
    noShowGraceMinutes: 30,
    applyCommissionToNoShow: false,
    tiers: []
  });

  // Designer-created services (admin read-only)
  const [designerServices, setDesignerServices] = useState([]);

  // Categories state
  const [categories, setCategories] = useState([]);

  const loadCatalog = async () => {
    try {
      const [categoryResponse, designerServiceResponse, pricingResponse, commissionResponse, policyResponse] = await Promise.all([
        apiClient.get('/admin/catalog/categories'),
        apiClient.get('/admin/catalog/personal-stylist-services'),
        apiClient.get('/admin/catalog/settings/pricing'),
        apiClient.get('/admin/catalog/settings/commission'),
        apiClient.get('/admin/catalog/settings/cancellation_policy'),
      ]);
      setDesignerServices(Array.isArray(designerServiceResponse.data) ? designerServiceResponse.data : []);
      setCategories((categoryResponse.data || []).map((category) => ({ ...category, status: category.active ? 'Active' : 'Disabled' })));
      if (Object.keys(pricingResponse.data || {}).length) setPricingConfig((current) => ({ ...current, ...pricingResponse.data }));
      if (Object.keys(commissionResponse.data || {}).length) setCommissionConfig((current) => ({ ...current, ...commissionResponse.data }));
      if (Object.keys(policyResponse.data || {}).length) {
        setCancellationPolicy((current) => ({
          ...current,
          ...policyResponse.data,
          tiers: Array.isArray(policyResponse.data.tiers) ? policyResponse.data.tiers : current.tiers,
        }));
      }
    } catch (error) { addToast(error.message || 'Could not load the saved catalog.', 'error'); }
  };

  useEffect(() => { loadCatalog(); }, []);

  const handleSavePricing = async (e) => {
    e.preventDefault();
    try { await apiClient.put('/admin/catalog/settings/pricing', pricingConfig); addToast('Pricing configuration saved.', 'success'); }
    catch (error) { addToast(error.message || 'Could not save pricing configuration.', 'error'); }
  };

  const handleSaveCommission = async (e) => {
    e.preventDefault();
    try { await apiClient.put('/admin/catalog/settings/commission', commissionConfig); addToast('Commission configuration saved.', 'success'); }
    catch (error) { addToast(error.message || 'Could not save commission configuration.', 'error'); }
  };

  const handleSaveCancellationPolicy = async (e) => {
    e.preventDefault();
    try {
      await apiClient.put('/admin/catalog/settings/cancellation_policy', cancellationPolicy);
      addToast('Cancellation & tiered refund policy saved.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not save cancellation policy.', 'error');
    }
  };

  const addPolicyTier = () => {
    setCancellationPolicy((prev) => ({
      ...prev,
      tiers: [
        ...(prev.tiers || []),
        { minHoursBeforeAppointment: 24, maxHoursBeforeAppointment: null, refundPercent: 0, label: 'Custom Policy Band' },
      ],
    }));
  };

  const updatePolicyTier = (idx, field, value) => {
    setCancellationPolicy((prev) => ({
      ...prev,
      tiers: (prev.tiers || []).map((tier, i) => (i === idx ? { ...tier, [field]: value } : tier)),
    }));
  };

  const removePolicyTier = (idx) => {
    setCancellationPolicy((prev) => ({
      ...prev,
      tiers: (prev.tiers || []).filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="zorevi-admin-dash">
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Services, Categories & Pricing</h1>
          <p className="zorevi-admin-dash__sub">
            Configure catalog services, fashion specializations, default ₹499 packages, and revenue share commissions.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #e5e7eb',
          marginBottom: '20px',
          overflowX: 'auto'
        }}
      >
        {[
          { id: 'services', label: 'Personal Stylist Services', icon: Layers },
          { id: 'categories', label: 'Fashion Categories', icon: Tag },
          { id: 'pricing', label: 'Pricing Configuration', icon: DollarSign },
          { id: 'commissions', label: 'Commission Settings', icon: Percent }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(`/admin/${tab.id === 'services' ? 'services' : tab.id}`)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 18px',
                background: 'none',
                border: 'none',
                borderBottom: isActive ? '3px solid #7c3aed' : '3px solid transparent',
                color: isActive ? '#7c3aed' : '#6b7280',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.95rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SERVICES CATALOG */}
      {activeTab === 'services' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e1b4b' }}>Personal Stylist-Added Services</h3>
            <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>{designerServices.length} services</span>
          </div>

          {designerServices.length === 0 ? (
            <div className="zorevi-admin-card" style={{ textAlign: 'center', color: '#6b7280' }}>
              No personal stylist-added services have been created yet.
            </div>
          ) : (
            <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="zorevi-admin-table-wrap">
                <table className="zorevi-admin-table">
                  <thead>
                    <tr>
                      <th>Personal Stylist</th>
                      <th>Service</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Session Duration</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {designerServices.map((service) => (
                      <tr key={service.id}>
                        <td>
                          <strong>{service.designerName}</strong>
                          <div style={{ marginTop: '3px', fontSize: '0.72rem', color: '#6b7280' }}>
                            ID: {service.designerId}
                          </div>
                        </td>
                        <td>
                          <strong>{service.name}</strong>
                          <div style={{ maxWidth: '320px', marginTop: '3px', fontSize: '0.78rem', color: '#6b7280' }}>
                            {service.description || 'No description'}
                          </div>
                        </td>
                        <td>{service.categoryName || 'General'}</td>
                        <td><strong>{formatCurrency(Number(service.price || 0))}</strong></td>
                        <td>{Number(service.durationMinutes || 0) / 60} hours</td>
                        <td>
                          <Badge variant={service.active ? 'success' : 'default'}>
                            {service.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="zorevi-admin-table">
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Slug</th>
                <th>Active Personal Stylists</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{cat.name}</div>
                  </td>
                  <td style={{ color: '#6b7280', fontFamily: 'monospace' }}>/{cat.slug}</td>
                  <td>—</td>
                  <td>
                    <Badge variant={cat.status === 'Active' ? 'success' : 'default'}>
                      {cat.status}
                    </Badge>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="zorevi-btn zorevi-btn--outline"
                      style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                      onClick={() => {
                        apiClient.put(`/admin/catalog/categories/${encodeURIComponent(cat.id)}`, {
                          name: cat.name, slug: cat.slug, description: cat.description || '',
                          active: cat.status !== 'Active', sortOrder: cat.sortOrder || 0,
                        }).then(loadCatalog).then(() => addToast(`Category ${cat.name} updated.`, 'success'))
                          .catch((error) => addToast(error.message || 'Could not update category.', 'error'));
                      }}
                    >
                      {cat.status === 'Active' ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: PRICING CONFIGURATION */}
      {activeTab === 'pricing' && (
        <div style={{ maxWidth: '680px' }}>
          <div className="zorevi-admin-card">
            <h3 className="zorevi-admin-card__title">Base Marketplace Package Rules</h3>
            <p style={{ fontSize: '0.88rem', color: '#6b7280', margin: '0 0 20px 0' }}>
              These rules set the baseline starting quotation across the platform (₹499 / 2 hours) and tax rates.
            </p>

            <form onSubmit={handleSavePricing} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    Default Starting Package (INR)
                  </label>
                  <input
                    type="number"
                    value={pricingConfig.defaultStartingPackage}
                    onChange={(e) =>
                      setPricingConfig({ ...pricingConfig, defaultStartingPackage: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                    Reference screenshot headline rate: ₹499
                  </span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    Standard Duration (Hours)
                  </label>
                  <input
                    type="number"
                    value={pricingConfig.defaultDurationHours}
                    onChange={(e) =>
                      setPricingConfig({ ...pricingConfig, defaultDurationHours: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Default slot duration: 2 hours</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    GST Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    value={pricingConfig.gstRate}
                    onChange={(e) =>
                      setPricingConfig({ ...pricingConfig, gstRate: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Itemized tax on customer checkout (18%)</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    Free Cancellation Window (Hours)
                  </label>
                  <input
                    type="number"
                    value={pricingConfig.cancellationWindowHours}
                    onChange={(e) =>
                      setPricingConfig({ ...pricingConfig, cancellationWindowHours: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Full refund if cancelled before 24h</span>
                </div>
              </div>

              <button
                type="submit"
                className="zorevi-btn zorevi-btn--primary"
                style={{ alignSelf: 'flex-start', marginTop: '10px' }}
              >
                <Save size={16} /> Save Pricing Parameters
              </button>
            </form>
          </div>

          <div className="zorevi-admin-card" style={{ marginTop: '20px' }}>
            <h3 className="zorevi-admin-card__title">Cancellation Grace Period &amp; Configurable Refund Tiers</h3>
            <p style={{ fontSize: '0.86rem', color: '#6b7280', margin: '0 0 16px 0' }}>
              Configure the post-advance grace window (10 min approved default), normal 24h window, 30-min no-show grace, and optional post-grace refund bands. Leave tiers empty to route all post-grace refunds through Admin review.
            </p>
            <form onSubmit={handleSaveCancellationPolicy} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>Grace Period (Minutes)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={cancellationPolicy.gracePeriodMinutes}
                    onChange={(e) => setCancellationPolicy({ ...cancellationPolicy, gracePeriodMinutes: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>Normal Window (Hours)</label>
                  <input
                    type="number"
                    min="1"
                    value={cancellationPolicy.normalCancellationHours}
                    onChange={(e) => setCancellationPolicy({ ...cancellationPolicy, normalCancellationHours: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>No-Show Grace (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    value={cancellationPolicy.noShowGraceMinutes}
                    onChange={(e) => setCancellationPolicy({ ...cancellationPolicy, noShowGraceMinutes: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: '#1e1b4b' }}>
                <input
                  type="checkbox"
                  checked={Boolean(cancellationPolicy.applyCommissionToNoShow)}
                  onChange={(e) => setCancellationPolicy({ ...cancellationPolicy, applyCommissionToNoShow: e.target.checked })}
                />
                <span>Deduct Zorevi commission on verified no-show compensation (unapproved default: off)</span>
              </label>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.86rem', color: '#1e1b4b' }}>Tiered Post-Grace Refund Bands ({(cancellationPolicy.tiers || []).length})</strong>
                  <button type="button" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm" onClick={addPolicyTier}>+ Add Policy Tier</button>
                </div>
                {(cancellationPolicy.tiers || []).length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: '#6b7280', margin: 0 }}>
                    No unapproved refund percentages are active. Post-grace cancellations enter Admin review until explicit tiers are added.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {cancellationPolicy.tiers.map((tier, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.2fr auto', gap: 8, alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          placeholder="Min hrs"
                          value={tier.minHoursBeforeAppointment}
                          onChange={(e) => updatePolicyTier(idx, 'minHoursBeforeAppointment', Number(e.target.value))}
                          style={{ padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Max hrs (blank=∞)"
                          value={tier.maxHoursBeforeAppointment ?? ''}
                          onChange={(e) => updatePolicyTier(idx, 'maxHoursBeforeAppointment', e.target.value === '' ? null : Number(e.target.value))}
                          style={{ padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="Refund %"
                          value={tier.refundPercent}
                          onChange={(e) => updatePolicyTier(idx, 'refundPercent', Number(e.target.value))}
                          style={{ padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                        />
                        <input
                          type="text"
                          placeholder="Label"
                          value={tier.label || ''}
                          onChange={(e) => updatePolicyTier(idx, 'label', e.target.value)}
                          style={{ padding: '8px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                        />
                        <button type="button" className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm" style={{ color: '#DC2626' }} onClick={() => removePolicyTier(idx)}>
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="zorevi-btn zorevi-btn--primary" style={{ alignSelf: 'flex-start' }}>
                <Save size={16} /> Save Cancellation &amp; Refund Policy
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 4: COMMISSION SETTINGS */}
      {activeTab === 'commissions' && (
        <div style={{ maxWidth: '680px' }}>
          <div className="zorevi-admin-card">
            <h3 className="zorevi-admin-card__title">Platform Commission & Payout Tiers</h3>
            <p style={{ fontSize: '0.88rem', color: '#6b7280', margin: '0 0 20px 0' }}>
              Configure revenue cut automatically deducted from confirmed booking payouts.
            </p>

            <form onSubmit={handleSaveCommission} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    Standard Platform Commission (%)
                  </label>
                  <input
                    type="number"
                    value={commissionConfig.standardRate}
                    onChange={(e) =>
                      setCommissionConfig({ ...commissionConfig, standardRate: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                    Approved Zorevi default commission: 5%
                  </span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                    Top Rated / VIP Stylist Rate (%)
                  </label>
                  <input
                    type="number"
                    value={commissionConfig.vipRate}
                    onChange={(e) =>
                      setCommissionConfig({ ...commissionConfig, vipRate: Number(e.target.value) })
                    }
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Reduced rate for personal stylists with 50+ bookings</span>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                  Payout Schedule
                </label>
                <select
                  value={commissionConfig.payoutCycle}
                  onChange={(e) =>
                    setCommissionConfig({ ...commissionConfig, payoutCycle: e.target.value })
                  }
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                >
                  <option value="WEEKLY_WEDNESDAY">Weekly (Every Wednesday via Direct Bank / UPI)</option>
                  <option value="BI_WEEKLY">Bi-weekly (1st and 15th of each month)</option>
                  <option value="DAILY_ON_COMPLETION">Daily after 24h booking closure</option>
                </select>
              </div>

              <button
                type="submit"
                className="zorevi-btn zorevi-btn--primary"
                style={{ alignSelf: 'flex-start', marginTop: '10px' }}
              >
                <Save size={16} /> Save Commission Rules
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminServices;

