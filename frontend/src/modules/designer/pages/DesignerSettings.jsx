import { useEffect, useState } from 'react';
import { Settings, Bell, Lock, CreditCard, Shield, Save } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';

export default function DesignerSettings() {
  const { addToast } = useApp();

  const [instantBooking, setInstantBooking] = useState(false);
  const [leadTime, setLeadTime] = useState('24 hours');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient.get('/dashboard/preferences').then(({ data }) => {
      if (!active) return;
      const saved = data?.preferences || {};
      if (typeof saved.instantBooking === 'boolean') setInstantBooking(saved.instantBooking);
      if (saved.leadTime) setLeadTime(saved.leadTime);
    }).catch((error) => addToast(error.message || 'Could not load studio settings.', 'error'));
    return () => { active = false; };
  }, [addToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await apiClient.put('/dashboard/preferences', { instantBooking, leadTime }); addToast('Studio settings saved.', 'success'); }
    catch (error) { addToast(error.message || 'Could not save studio settings.', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%', paddingBottom: '60px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
          Studio Settings
        </h1>
        <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
          Manage your booking rules and notification preferences.
        </p>
      </div>

      <form onSubmit={handleSave}>
        {/* Booking Rules Card */}
        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '28px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '16px' }}>
            Booking Preferences & Lead Time
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px', borderBottom: '1px solid #F3F4F6', marginBottom: '16px' }}>
            <div>
              <strong style={{ fontSize: '0.9rem', color: '#1E1B4B' }}>Instant Booking Acceptance</strong>
              <p style={{ fontSize: '0.78rem', color: '#6B7280', margin: '2px 0 0' }}>
                Automatically confirm bookings if the slot is open on your calendar
              </p>
            </div>
            <input
              type="checkbox"
              checked={instantBooking}
              onChange={() => setInstantBooking(!instantBooking)}
              style={{ width: '18px', height: '18px', accentColor: '#7C3AED', cursor: 'pointer' }}
            />
          </div>

          <div className="zorevi-auth-field">
            <label>Minimum Booking Notice / Lead Time</label>
            <select
              className="zorevi-input"
              value={leadTime}
              onChange={(e) => setLeadTime(e.target.value)}
            >
              <option value="6 hours">6 hours notice</option>
              <option value="12 hours">12 hours notice</option>
              <option value="24 hours">24 hours notice (Recommended)</option>
              <option value="48 hours">48 hours notice</option>
            </select>
          </div>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #F3F4F6', padding: '24px', marginBottom: '24px', color: '#6B7280' }}>
          Payout account setup is not connected yet. Bank details are not saved in dashboard preferences.
        </div>

        <button type="submit" disabled={saving} className="zorevi-btn zorevi-btn--primary zorevi-btn--lg">
          <Save size={16} /> Save Studio Settings
        </button>
      </form>
    </div>
  );
}

