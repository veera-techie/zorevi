import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LifeBuoy,
  Star,
  BarChart3,
  Settings,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  Eye,
  FileSpreadsheet
} from 'lucide-react';
import { formatDate } from '../../../utils';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import Badge from '../../../components/common/Badge';
import Modal from '../../../components/common/Modal';
import './AdminStyles.css';

const AdminSupportReviews = ({ initialTab }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useApp();

  const getInitialTab = () => {
    if (initialTab) return initialTab;
    const path = location.pathname;
    if (path.includes('/reviews')) return 'reviews';
    if (path.includes('/reports')) return 'reports';
    if (path.includes('/settings')) return 'settings';
    return 'support';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [initialTab, location.pathname]);
  const [tickets, setTickets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  useEffect(() => {
    let active = true;
    apiClient.get('/admin/dashboard/support-tickets').then(({ data }) => {
      if (active && Array.isArray(data)) setTickets(data.map((ticket) => ({ ...ticket, status: ticket.status === 'IN_PROGRESS' ? 'In Progress' : ticket.status.charAt(0) + ticket.status.slice(1).toLowerCase(), priority: ticket.priority === 'NORMAL' ? 'Medium' : ticket.priority })));
    }).catch((error) => { if (active) addToast(error.message || 'Could not load support tickets.', 'error'); });
    Promise.all([
      apiClient.get('/admin/dashboard/reviews'),
      apiClient.get('/admin/dashboard/website-reviews'),
    ]).then(([designerResponse, websiteResponse]) => {
      if (!active) return;
      const designerReviews = Array.isArray(designerResponse.data)
        ? designerResponse.data.map((review) => ({ ...review, reviewType: 'DESIGNER' }))
        : [];
      const websiteReviews = Array.isArray(websiteResponse.data)
        ? websiteResponse.data.map((review) => ({ ...review, designerName: 'Zorevi Website', reviewType: 'WEBSITE' }))
        : [];
      setReviews([...designerReviews, ...websiteReviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    })
      .catch((error) => { if (active) addToast(error.message || 'Could not load review moderation queue.', 'error'); });
    apiClient.get('/admin/dashboard/audit-logs?page=0&size=50').then(({ data }) => {
      if (active && Array.isArray(data?.items)) setAuditLogs(data.items);
    }).catch((error) => { if (active) addToast(error.message || 'Could not load audit history.', 'error'); });
    return () => { active = false; };
  }, [addToast]);

  const handleResolveTicket = async (ticketId) => {
    try {
      const { data } = await apiClient.patch(`/admin/dashboard/support-tickets/${encodeURIComponent(ticketId)}`, { status: 'RESOLVED' });
      setTickets((prev) => prev.map((ticket) => ticket.id === ticketId ? { ...ticket, ...data, status: 'Resolved' } : ticket));
      addToast(`Ticket ${ticketId} marked as resolved`, 'success');
      setSelectedTicket(null);
    } catch (error) { addToast(error.message || 'Could not resolve support ticket.', 'error'); }
  };

  const handleModerateReview = async (reviewId, action) => {
    try {
      const review = reviews.find((item) => item.id === reviewId);
      const path = review?.reviewType === 'WEBSITE' ? 'website-reviews' : 'reviews';
      const { data } = await apiClient.patch(`/admin/dashboard/${path}/${encodeURIComponent(reviewId)}`, { status: action === 'approved' ? 'PUBLISHED' : 'HIDDEN' });
      setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, ...data } : r));
      addToast(`Review ${reviewId} ${action === 'approved' ? 'published' : 'hidden'}`, 'info');
    } catch (error) { addToast(error.message || 'Could not moderate this review.', 'error'); }
  };

  const handleExportReport = async (reportType) => {
    try {
      const { data } = await apiClient.get(`/admin/dashboard/reports/${reportType}`);
      const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `zorevi-${reportType.toLowerCase()}.csv`; link.click(); URL.revokeObjectURL(url);
      addToast(`${reportType} report downloaded.`, 'success');
    } catch (error) { addToast(error.message || 'Could not export report.', 'error'); }
  };

  return (
    <div className="zorevi-admin-dash">
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Support, Reviews & Reports</h1>
          <p className="zorevi-admin-dash__sub">
            Manage persisted support tickets and reviews. Reporting and audit history are not connected yet.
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
          { id: 'support', label: 'Support Tickets', icon: LifeBuoy, count: tickets.length },
          { id: 'reviews', label: 'Reviews & Moderation', icon: Star, count: reviews.length },
          { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
          { id: 'settings', label: 'Audit & Settings', icon: Settings }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                const routes = { support: 'support', reviews: 'reviews', reports: 'reports', settings: 'settings' };
                navigate(`/admin/${routes[tab.id]}`);
              }}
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
              {tab.count !== undefined && (
                <span
                  style={{
                    background: isActive ? '#f5f3ff' : '#f3f4f6',
                    color: isActive ? '#7c3aed' : '#6b7280',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUPPORT TICKETS */}
      {activeTab === 'support' && (
        <div>
          {/* Priority breakdown cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '16px',
              marginBottom: '20px'
            }}
          >
            <div className="zorevi-admin-stat-card">
              <span className="zorevi-admin-stat-label">Total Open Tickets</span>
              <span className="zorevi-admin-stat-val">{tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length}</span>
              <span className="zorevi-admin-stat-sub" style={{ color: '#ef4444' }}>{tickets.filter((t) => t.priority === 'High' && !['Resolved', 'Closed'].includes(t.status)).length} High Priority</span>
            </div>
            <div className="zorevi-admin-stat-card">
              <span className="zorevi-admin-stat-label">Avg. Resolution Time</span>
              <span className="zorevi-admin-stat-val">—</span>
              <span className="zorevi-admin-stat-sub">No resolution-time report</span>
            </div>
            <div className="zorevi-admin-stat-card">
              <span className="zorevi-admin-stat-label">Booking Reschedule Req.</span>
              <span className="zorevi-admin-stat-val">{tickets.filter((t) => /booking|reschedule/i.test(t.category)).length}</span>
              <span className="zorevi-admin-stat-sub" style={{ color: '#f59e0b' }}>Action Needed</span>
            </div>
            <div className="zorevi-admin-stat-card">
              <span className="zorevi-admin-stat-label">Payment Inquiries</span>
              <span className="zorevi-admin-stat-val">{tickets.filter((t) => /payment|refund|billing/i.test(t.category)).length}</span>
              <span className="zorevi-admin-stat-sub">Current ticket count</span>
            </div>
          </div>

          <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Subject</th>
                  <th>User / Role</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, color: '#7c3aed' }}>{t.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.subject}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Category: {t.category || 'Booking Issue'}</div>
                    </td>
                    <td>
                      <div>{t.userName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{t.userRole || 'Customer'}</div>
                    </td>
                    <td>
                      <span
                        style={{
                          background:
                            t.priority === 'High'
                              ? '#fef2f2'
                              : t.priority === 'Medium'
                              ? '#fffbeb'
                              : '#f0fdf4',
                          color:
                            t.priority === 'High'
                              ? '#ef4444'
                              : t.priority === 'Medium'
                              ? '#f59e0b'
                              : '#16a34a',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700
                        }}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td>
                      <Badge
                        variant={
                          t.status === 'Resolved'
                            ? 'success'
                            : t.status === 'In Progress'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {t.status}
                      </Badge>
                    </td>
                    <td>Unassigned</td>
                    <td style={{ fontSize: '0.8rem', color: '#6b7280' }}>{t.updatedAt ? formatDate(t.updatedAt) : '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="zorevi-btn zorevi-btn--outline"
                        style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                        onClick={() => setSelectedTicket(t)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: REVIEWS & MODERATION */}
      {activeTab === 'reviews' && (
        <div>
          <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Review ID</th>
                  <th>Customer</th>
                  <th>Review Target</th>
                  <th>Rating</th>
                  <th>Review Feedback</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Moderation Action</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((rev) => (
                  <tr key={rev.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{rev.id}</td>
                    <td>{rev.customerName || 'Customer'}</td>
                    <td style={{ fontWeight: 600 }}>{rev.reviewType === 'WEBSITE' ? 'Zorevi Website' : rev.designerName || 'Personal Stylist'}</td>
                    <td>
                      <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                        {'★'.repeat(rev.rating)} ({rev.rating})
                      </span>
                    </td>
                    <td style={{ maxWidth: '340px' }}>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#374151' }}>
                        "{rev.comment || rev.text}"
                      </p>
                      <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                        Booking #{rev.bookingReference || '—'}
                      </span>
                    </td>
                    <td>
                      <Badge
                        variant={
                          rev.status === 'HIDDEN'
                            ? 'danger'
                            : rev.status === 'PUBLISHED'
                            ? 'success'
                            : 'info'
                        }
                      >
                        {rev.status || 'PUBLISHED'}
                      </Badge>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button
                          className="zorevi-btn zorevi-btn--primary"
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={() => handleModerateReview(rev.id, 'approved')}
                        >
                          Approve
                        </button>
                        <button
                          className="zorevi-btn zorevi-btn--outline"
                          style={{ padding: '4px 8px', fontSize: '0.72rem', color: '#ef4444' }}
                          onClick={() => handleModerateReview(rev.id, 'flagged')}
                        >
                          Hide / Flag
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: REPORTS & ANALYTICS */}
      {activeTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="zorevi-admin-card">
            <h3 className="zorevi-admin-card__title">Exportable Platform Reports</h3>
            <p style={{ fontSize: '0.88rem', color: '#6b7280', margin: '0 0 20px 0' }}>
            Download CSV exports generated from current persisted platform records.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '16px'
              }}
            >
              {[
                { title: 'Bookings & Styling Log', desc: 'Bookings, payment status and verified totals.', type: 'BOOKINGS' },
                { title: 'Payment Transactions', desc: 'Payment attempts and verification states.', type: 'PAYMENTS' },
                { title: 'Personal Stylist Payout Settlements', desc: 'Gross, commission and payout settlement records.', type: 'PAYOUTS' },
                { title: 'Customer Refunds & Disputes', desc: 'Refund status and external settlement references.', type: 'REFUNDS' }
              ].map((rep, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '1rem', color: '#1e1b4b' }}>
                      {rep.title}
                    </h4>
                    <p style={{ margin: '0 0 14px 0', fontSize: '0.8rem', color: '#6b7280' }}>
                      {rep.desc}
                    </p>
                  </div>
                  <button
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => handleExportReport(rep.type)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '0.85rem' }}
                  >
                    <Download size={16} /> Download CSV
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOG & SETTINGS */}
      {activeTab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="zorevi-admin-card">
            <h3 className="zorevi-admin-card__title">System & Platform Health</h3>
            <p style={{ margin: 0, color: '#6b7280' }}>Audit events record administrative changes and report exports. Payouts and refunds require an external transaction reference before they can be marked paid.</p>
          </div>

          {/* Audit Log Table */}
          <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e1b4b' }}>
                Audit Log (Recent Staff & Admin Activity)
              </h3>
            </div>
            {auditLogs.length > 0 ? <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Admin / System</th>
                  <th>Action Taken</th>
                  <th>Target Details</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.8rem', color: '#6b7280' }}>{log.createdAt ? formatDate(log.createdAt) : '—'}</td>
                    <td style={{ fontWeight: 600, color: '#1e1b4b' }}>{log.actorEmail}</td>
                    <td style={{ color: '#7c3aed', fontWeight: 600 }}>{log.action}</td>
                    <td>{log.entityType}{log.entityReference ? ` · ${log.entityReference}` : ''}<div style={{ color: '#6b7280', fontSize: '0.75rem' }}>{log.detailsJson}</div></td>
                    <td>
                      <Badge variant="success">Logged</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table> : <p style={{ margin: 20, color: '#6b7280' }}>No admin audit events have been recorded yet.</p>}
          </div>
        </div>
      )}

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <Modal
          isOpen={!!selectedTicket}
          onClose={() => setSelectedTicket(null)}
          title={`Ticket Details: ${selectedTicket.id}`}
        >
          <div>
            <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
              <div><strong>Subject:</strong> {selectedTicket.subject}</div>
              <div style={{ marginTop: '6px' }}><strong>User:</strong> {selectedTicket.userName} ({selectedTicket.userRole})</div>
              <div style={{ marginTop: '6px' }}><strong>Priority:</strong> {selectedTicket.priority}</div>
              <div style={{ marginTop: '6px' }}><strong>Status:</strong> {selectedTicket.status}</div>
              <div style={{ marginTop: '12px', borderTop: '1px solid #e5e7eb', paddingTop: '10px' }}>
                <strong>Description / Customer Notes:</strong>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#4b5563' }}>
                  {selectedTicket.description}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              {selectedTicket.status !== 'Resolved' && (
                <button
                  className="zorevi-btn zorevi-btn--primary"
                  onClick={() => handleResolveTicket(selectedTicket.id)}
                >
                  <CheckCircle2 size={16} /> Mark as Resolved
                </button>
              )}
              <button
                className="zorevi-btn zorevi-btn--outline"
                onClick={() => setSelectedTicket(null)}
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminSupportReviews;

