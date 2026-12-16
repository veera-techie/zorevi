import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserCheck, ShieldCheck, Calendar, DollarSign,
  TrendingUp, Download, CheckCircle2, AlertCircle, ArrowRight
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import GlobalProfileImage from '../../../components/common/GlobalProfileImage';
import { resolveStylistImage } from '../../../utils/stylistImage';
import './AdminStyles.css';

export default function AdminDashboard() {
  const { addToast } = useApp();
  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  useEffect(() => {
    let active = true;
    apiClient.get('/admin/dashboard/overview').then(({ data }) => { if (active) setOverview(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load admin overview.', 'error'); });
    apiClient.get('/admin/personal-stylist-applications').then(({ data }) => {
      if (active && Array.isArray(data)) setApplications(data.filter((item) => ['PENDING_REVIEW', 'IN_REVIEW', 'CHANGES_REQUESTED'].includes(String(item.application?.status || '').toUpperCase())).slice(0, 4));
    }).catch((error) => { if (active) addToast(error.message || 'Could not load the verification queue.', 'error'); });
    apiClient.get('/admin/dashboard/recent-bookings').then(({ data }) => { if (active && Array.isArray(data)) setRecentBookings(data); })
      .catch((error) => { if (active) addToast(error.message || 'Could not load recent bookings.', 'error'); });
    return () => { active = false; };
  }, [addToast]);

  return (
    <div className="zorevi-admin-dash">
      {/* Header */}
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Good morning, Admin</h1>
          <p className="zorevi-admin-dash__sub">Here's your live marketplace overview across India.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--outline zorevi-btn--sm"
            onClick={async () => {
              try {
                const { data } = await apiClient.get('/admin/dashboard/reports/BOOKINGS');
                const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
                const link = document.createElement('a');
                link.href = url;
                link.download = 'zorevi-bookings.csv';
                link.click();
                URL.revokeObjectURL(url);
                addToast('Bookings report downloaded.', 'success');
              } catch (error) {
                addToast(error.message || 'Could not export report.', 'error');
              }
            }}
          >
            <Download size={14} /> Export Report
          </button>
          <Link to="/admin/verification" className="zorevi-btn zorevi-btn--primary zorevi-btn--sm">
            Review Applications ({overview?.pendingApplications ?? '…'})
          </Link>
        </div>
      </div>

      {/* 6 Key Stats Cards */}
      <div className="zorevi-admin-stats-grid">
        <div className="zorevi-admin-stat-card">
          <span className="zorevi-admin-stat-label">Registered Customers</span>
          <div className="zorevi-admin-stat-val">{overview?.customers?.toLocaleString() ?? '—'}</div>
          <span className="zorevi-admin-stat-sub">Accounts in database</span>
        </div>

        <div className="zorevi-admin-stat-card">
          <span className="zorevi-admin-stat-label">Total Personal Stylists</span>
          <div className="zorevi-admin-stat-val">{overview?.designers?.toLocaleString() ?? '—'}</div>
          <span className="zorevi-admin-stat-sub">Accounts in database</span>
        </div>

        <div className="zorevi-admin-stat-card" style={{ background: '#FAF5FF', borderColor: '#DDD6FE' }}>
          <span className="zorevi-admin-stat-label" style={{ color: '#7C3AED' }}>Pending Approvals</span>
          <div className="zorevi-admin-stat-val" style={{ color: '#7C3AED' }}>{overview?.pendingApplications ?? '—'}</div>
          <span style={{ fontSize: '0.7rem', color: '#7C3AED', fontWeight: '600' }}>In verification queue</span>
        </div>

        <div className="zorevi-admin-stat-card">
          <span className="zorevi-admin-stat-label">Total Bookings</span>
          <div className="zorevi-admin-stat-val">{overview?.bookings?.toLocaleString() ?? '—'}</div>
          <span className="zorevi-admin-stat-sub">All booking records</span>
        </div>

        <div className="zorevi-admin-stat-card">
          <span className="zorevi-admin-stat-label">ZorWallet Escrow</span>
          <div className="zorevi-admin-stat-val">₹{overview?.verifiedPaymentTotal?.toLocaleString('en-IN') ?? '—'}</div>
          <span className="zorevi-admin-stat-sub">Verified payments held and settled</span>
        </div>

        <div className="zorevi-admin-stat-card">
          <span className="zorevi-admin-stat-label">Awaiting Stylist Approval</span>
          <div className="zorevi-admin-stat-val">{overview?.pendingBookings?.toLocaleString() ?? '—'}</div>
          <span style={{ fontSize: '0.7rem', color: '#6B7280' }}>Awaiting a status transition</span>
        </div>
      </div>

      <div className="zorevi-admin-card" style={{ marginBottom: "24px" }}><p style={{ margin: 0, color: "#6B7280" }}>Historical growth, category share, payout, and support analytics are not available from the current backend yet. The totals above are live database figures.</p></div>

      {/* Two Column Table Previews: Verification Queue & Recent Bookings */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Verification Queue Preview */}
        <div className="zorevi-admin-card">
          <div className="zorevi-admin-card__title">
            <span>Personal Stylist Verification Queue</span>
            <Link to="/admin/verification" style={{ fontSize: '0.8rem', color: '#7C3AED', fontWeight: '600', textDecoration: 'none' }}>
              View queue →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {applications.map(({ application: app }) => (
              <div key={app.applicationId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: '#F9FAFB', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <GlobalProfileImage
                    userId={app.userId}
                    fallbackImage={resolveStylistImage({ id: app.applicationId, name: app.fullName })}
                    alt={app.fullName}
                    style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%' }}
                  />
                  <div>
                    <strong style={{ fontSize: '0.85rem', color: '#1E1B4B' }}>{app.fullName}</strong>
                    <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>{app.skills?.[0] || 'Personal Stylist'} • {app.city}</div>
                  </div>
                </div>

                <Link to="/admin/verification" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">
                  Review
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Bookings Preview */}
        <div className="zorevi-admin-card">
          <div className="zorevi-admin-card__title">
            <span>Recent Bookings</span>
            <Link to="/admin/bookings" style={{ fontSize: '0.8rem', color: '#7C3AED', fontWeight: '600', textDecoration: 'none' }}>
              View all →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {recentBookings.slice(0, 3).map((b) => (
              <div key={b.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: '#F9FAFB', borderRadius: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <strong style={{ fontSize: '0.85rem', color: '#1E1B4B' }}>#{b.id}</strong>
                    <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>• {b.customerName}</span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#7C3AED' }}>{b.service} with {b.designerName}</div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '0.85rem', color: '#1E1B4B' }}>₹{b.designerFee}</strong>
                  <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: '600' }}>{b.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="zorevi-admin-card"><p style={{ margin: 0, color: "#6B7280" }}>Refunds and payouts are tracked with admin approval and external transaction references. Reports can be downloaded as CSV, and admin changes appear in audit history.</p></div>
    </div>
  );
}

