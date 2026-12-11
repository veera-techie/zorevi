import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  Scissors,
  Calendar,
  CreditCard,
  RotateCcw,
  Search,
  Filter,
  Download,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Check,
  X,
  FileSpreadsheet
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { formatCurrency, formatDate } from '../../../utils';
import { useApp } from '../../../context/AppContext';
import ImageWithFallback from '../../../components/common/ImageWithFallback';
import Badge from '../../../components/common/Badge';
import Modal from '../../../components/common/Modal';
import './AdminStyles.css';

const AdminOperations = ({ initialTab }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useApp();

  // Determine initial tab from prop or URL pathname
  const getInitialTab = () => {
    if (initialTab) return initialTab;
    const path = location.pathname;
    if (path.includes('/designers')) return 'designers';
    if (path.includes('/bookings')) return 'bookings';
    if (path.includes('/payments')) return 'payments';
    if (path.includes('/refunds')) return 'refunds';
    if (path.includes('/payouts')) return 'payouts';
    return 'customers';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState(null); // 'customer', 'designer', 'booking', 'refund'

  useEffect(() => {
    setActiveTab(getInitialTab());
    setSearchTerm('');
    setStatusFilter('ALL');
  }, [initialTab, location.pathname]);

  // Dynamic state for actions
  const [customers, setCustomers] = useState([]);
  const [designers, setDesigners] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [payouts, setPayouts] = useState([]);

  useEffect(() => {
    let active = true;
    if (activeTab === 'refunds' || activeTab === 'payouts') {
      const query = new URLSearchParams({ page: '0', size: '100', search: searchTerm, status: statusFilter });
      apiClient.get(`/admin/dashboard/${activeTab}?${query.toString()}`).then(({ data }) => {
        if (!active || !Array.isArray(data?.items)) return;
        if (activeTab === 'refunds') setRefunds(data.items.map((r) => ({ id: r.id, bookingId: r.bookingReference, customerName: r.customerName, amount: r.amount, reason: r.reason, status: r.status, providerReference: r.providerReference })));
        else setPayouts(data.items);
      }).catch((error) => { if (active) addToast(error.message || `Could not load ${activeTab}.`, 'error'); });
      return () => { active = false; };
    }
    const type = activeTab.toUpperCase();
    const query = new URLSearchParams({ type, page: '0', size: '100', search: searchTerm, status: statusFilter });
    apiClient.get(`/admin/dashboard/operations?${query.toString()}`).then(({ data }) => {
      if (!active) return;
      const items = Array.isArray(data?.items) ? data.items : [];
      if (activeTab === 'customers') setCustomers(items.map((row) => ({ id: row.id, name: row.name, email: row.email, phone: '—', city: '—', joinedOn: row.createdAt ? formatDate(row.createdAt) : '—', totalBookings: null, totalSpent: null, status: row.status === 'ACTIVE' ? 'Active' : 'Suspended' })));
      if (activeTab === 'designers') setDesigners(items.map((row) => ({ id: row.id, name: row.name, brandName: '—', isVerified: row.status === 'ACTIVE', specializations: [], experience: '—', rating: '—', startingPrice: null, status: row.status })));
      if (activeTab === 'bookings') setBookings(items.map((row) => ({ id: row.id, customerName: row.name, designerName: row.role, serviceTitle: row.detail, totalAmount: row.amount || 0, status: row.status, paymentStatus: row.paymentStatus, date: row.createdAt })));
      if (activeTab === 'payments') setTransactions(items.map((row) => ({ id: row.id, bookingId: row.bookingReference, type: `${row.role} payment`, amount: row.amount || 0, paymentMethod: row.detail, date: row.createdAt, status: row.status === 'SUCCEEDED' ? 'Success' : row.status })));
    }).catch((error) => { if (active) addToast(error.message || 'Could not load admin records.', 'error'); });
    return () => { active = false; };
  }, [activeTab, searchTerm, statusFilter, addToast]);

  const handleExport = async (type) => {
    try {
      const key = ({ customers: 'ACCOUNTS', designers: 'ACCOUNTS', bookings: 'BOOKINGS', payments: 'PAYMENTS', refunds: 'REFUNDS', payouts: 'PAYOUTS' })[type] || 'BOOKINGS';
      const { data } = await apiClient.get(`/admin/dashboard/reports/${key}`);
      const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `zorevi-${key.toLowerCase()}.csv`; link.click(); URL.revokeObjectURL(url);
      addToast(`${key} report downloaded.`, 'success');
    } catch (error) { addToast(error.message || 'Could not export report.', 'error'); }
  };

  const handleToggleCustomerStatus = async (id, currentStatus) => {
    try {
      const enabled = String(currentStatus).toUpperCase() === 'SUSPENDED';
      await apiClient.patch(`/admin/dashboard/accounts/${encodeURIComponent(id)}/status`, { enabled, reason: enabled ? 'Reactivated by admin' : 'Suspended by admin' });
      const status = enabled ? 'Active' : 'Suspended';
      setCustomers((rows) => rows.map((row) => row.id === id ? { ...row, status } : row));
      setDesigners((rows) => rows.map((row) => row.id === id ? { ...row, status, isVerified: enabled } : row));
      setSelectedItem((row) => row?.id === id ? { ...row, status } : row);
      addToast(`Account ${enabled ? 'reactivated' : 'suspended'}.`, 'success');
    } catch (error) { addToast(error.message || 'Could not update account status.', 'error'); }
  };

  const handleRefundAction = async (id, action) => {
    try {
      const providerReference = action === 'MARK_PAID' ? window.prompt('Enter the external refund transaction reference:') : undefined;
      if (action === 'MARK_PAID' && !providerReference) return;
      const { data } = await apiClient.patch(`/admin/dashboard/refunds/${encodeURIComponent(id)}`, { action, providerReference });
      setRefunds((rows) => rows.map((row) => row.id === id ? { ...row, status: data.status, providerReference: data.providerReference } : row));
      addToast(`Refund updated to ${data.status}.`, 'success');
    } catch (error) { addToast(error.message || 'Could not update refund.', 'error'); }
  };

  const handlePayoutAction = async (id, action) => {
    try {
      const providerReference = action === 'MARK_PAID' ? window.prompt('Enter the external payout transaction reference:') : undefined;
      if (action === 'MARK_PAID' && !providerReference) return;
      const { data } = await apiClient.patch(`/admin/dashboard/payouts/${encodeURIComponent(id)}`, { action, providerReference });
      setPayouts((rows) => rows.map((row) => row.id === id ? data : row));
      addToast(`Payout updated to ${data.status}.`, 'success');
    } catch (error) { addToast(error.message || 'Could not update payout.', 'error'); }
  };

  const createRefund = async () => {
    const bookingReference = window.prompt('Booking reference to refund:'); if (!bookingReference) return;
    const amount = window.prompt('Refund amount (INR):'); if (!amount) return;
    const reason = window.prompt('Refund reason:'); if (!reason) return;
    try { const { data } = await apiClient.post('/admin/dashboard/refunds', { bookingReference, amount: Number(amount), reason }); setRefunds((rows) => [data, ...rows]); addToast('Refund request created.', 'success'); }
    catch (error) { addToast(error.message || 'Could not create refund request.', 'error'); }
  };

  const createPayout = async () => {
    const bookingReference = window.prompt('Completed booking reference for payout:'); if (!bookingReference) return;
    const commissionAmount = window.prompt('Platform commission amount (INR):'); if (commissionAmount == null) return;
    try { const { data } = await apiClient.post('/admin/dashboard/payouts', { bookingReference, commissionAmount: Number(commissionAmount) }); setPayouts((rows) => [data, ...rows]); addToast('Payout request created.', 'success'); }
    catch (error) { addToast(error.message || 'Could not create payout request.', 'error'); }
  };

  const selectedAccountSuspended = String(selectedItem?.status).toUpperCase() === 'SUSPENDED';

  return (
    <div className="zorevi-admin-dash">
      {/* Top Banner / Header */}
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Marketplace Operations</h1>
          <p className="zorevi-admin-dash__sub">
            Manage customer and designer accounts, bookings, verified payments, refunds and designer payouts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="zorevi-btn zorevi-btn--outline"
            onClick={() => handleExport(activeTab)}
          >
            <Download size={16} /> Export {activeTab.toUpperCase()}
          </button>
          {activeTab === 'refunds' && <button className="zorevi-btn zorevi-btn--primary" onClick={createRefund}>New Refund</button>}
          {activeTab === 'payouts' && <button className="zorevi-btn zorevi-btn--primary" onClick={createPayout}>New Payout</button>}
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
          { id: 'customers', label: 'Customers', icon: Users, count: customers.length },
          { id: 'designers', label: 'Designers', icon: Scissors, count: designers.length },
          { id: 'bookings', label: 'Bookings', icon: Calendar, count: bookings.length },
          { id: 'payments', label: 'ZorWallet Payments', icon: CreditCard, count: transactions.length },
          { id: 'refunds', label: 'Refunds', icon: RotateCcw, count: refunds.length },
          { id: 'payouts', label: 'Payouts', icon: CreditCard, count: payouts.length }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                navigate(`/admin/${tab.id}`);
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
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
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
            </button>
          );
        })}
      </div>

      {/* Search and Filters Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '14px 18px',
          borderRadius: '14px',
          marginBottom: '20px',
          border: '1px solid #f3f4f6',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px' }}>
          <Search size={18} color="#9ca3af" />
          <input
            type="text"
            placeholder={`Search ${activeTab} by name, ID, phone or email...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              fontSize: '0.9rem',
              color: '#1e1b4b'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#6b7280' }}>
            <Filter size={16} /> Status:
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              fontSize: '0.85rem',
              color: '#374151',
              outline: 'none'
            }}
          >
            <option value="ALL">All Statuses</option>
            {activeTab === 'customers' && (
              <>
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </>
            )}
            {activeTab === 'designers' && (
              <>
                <option value="Approved">Verified / Approved</option>
                <option value="Pending">Pending Review</option>
              </>
            )}
            {activeTab === 'bookings' && (
              <>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PENDING">Pending</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </>
            )}
            {activeTab === 'payments' && (
              <>
                <option value="Success">Success</option>
                <option value="Pending">Pending</option>
              </>
            )}
            {activeTab === 'refunds' && (
              <>
                <option value="Approved">Approved</option>
                <option value="Processed">Processed</option>
                <option value="Pending">Pending</option>
              </>
            )}
            {activeTab === 'payouts' && <><option value="REQUESTED">Requested</option><option value="APPROVED">Approved</option><option value="PAID">Paid</option><option value="REJECTED">Rejected</option></>}
          </select>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="zorevi-admin-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="zorevi-admin-table-wrap">
          {/* TAB 1: CUSTOMERS */}
          {activeTab === 'customers' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact Info</th>
                  <th>Location</th>
                  <th>Joined Date</th>
                  <th>Total Bookings</th>
                  <th>Total Spent</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers
                  .filter((c) =>
                    statusFilter === 'ALL' ? true : (c.status || 'Active') === statusFilter
                  )
                  .filter((c) =>
                    searchTerm
                      ? c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        c.email.toLowerCase().includes(searchTerm.toLowerCase())
                      : true
                  )
                  .map((cust) => (
                    <tr key={cust.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <ImageWithFallback
                            src={cust.avatar}
                            alt={cust.name}
                            style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{cust.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>ID: {cust.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>{cust.email}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{cust.phone}</div>
                      </td>
                      <td>{cust.city || '—'}</td>
                      <td>{cust.joinedOn || '—'}</td>
                      <td style={{ fontWeight: 600 }}>{cust.totalBookings ?? '—'}</td>
                      <td style={{ fontWeight: 700, color: '#1e1b4b' }}>
                        {cust.totalSpent == null ? '—' : formatCurrency(cust.totalSpent)}
                      </td>
                      <td>
                        <Badge
                          variant={(cust.status || 'Active') === 'Active' ? 'success' : 'danger'}
                        >
                          {cust.status || 'Active'}
                        </Badge>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="zorevi-btn zorevi-btn--outline"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => {
                            setSelectedItem(cust);
                            setModalType('customer');
                          }}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* TAB 2: DESIGNERS */}
          {activeTab === 'designers' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Designer</th>
                  <th>Specialization</th>
                  <th>Experience & City</th>
                  <th>Rating</th>
                  <th>Total Bookings</th>
                  <th>Verification</th>
                  <th>Commission</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {designers
                  .filter((d) =>
                    statusFilter === 'ALL'
                      ? true
                      : statusFilter === 'Approved'
                      ? d.isVerified
                      : !d.isVerified
                  )
                  .filter((d) =>
                    searchTerm
                      ? d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        d.brandName?.toLowerCase().includes(searchTerm.toLowerCase())
                      : true
                  )
                  .map((des) => (
                    <tr key={des.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <ImageWithFallback
                            src={des.avatar}
                            alt={des.name}
                            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{des.name}</div>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                              {des.brandName || 'Independent Stylist'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {des.specializations?.slice(0, 2).map((s) => (
                            <span
                              key={s}
                              style={{
                                background: '#f5f3ff',
                                color: '#7c3aed',
                                fontSize: '0.7rem',
                                padding: '2px 6px',
                                borderRadius: '4px'
                              }}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div>{des.experience || '—'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{des.city || '—'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#f59e0b' }}>
                          ★ {des.rating} <span style={{ color: '#6b7280', fontSize: '0.75rem' }}>({des.reviewCount})</span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{des.totalBookings ?? '—'}</td>
                      <td>
                        <Badge variant={des.isVerified ? 'success' : 'warning'}>
                          {des.isVerified ? 'Verified' : 'Pending'}
                        </Badge>
                      </td>
                      <td style={{ fontWeight: 700, color: '#7c3aed' }}>—</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="zorevi-btn zorevi-btn--outline"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => {
                            setSelectedItem(des);
                            setModalType('designer');
                          }}
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* TAB 3: BOOKINGS */}
          {activeTab === 'bookings' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Designer</th>
                  <th>Service & Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings
                  .filter((b) => (statusFilter === 'ALL' ? true : b.status === statusFilter))
                  .filter((b) =>
                    searchTerm
                      ? b.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        b.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        b.designerName?.toLowerCase().includes(searchTerm.toLowerCase())
                      : true
                  )
                  .map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: '#7c3aed' }}>{b.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.customerName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{b.customerPhone || '—'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.designerName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{b.city || '—'}</div>
                      </td>
                      <td>
                        <div>{b.serviceTitle}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          {formatDate(b.date)} • {b.time}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(b.totalAmount)}</td>
                      <td>
                        <Badge
                          variant={
                            b.status === 'CONFIRMED'
                              ? 'success'
                              : b.status === 'PENDING'
                              ? 'warning'
                              : b.status === 'COMPLETED'
                              ? 'info'
                              : 'danger'
                          }
                        >
                          {b.status}
                        </Badge>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="zorevi-btn zorevi-btn--outline"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => {
                            setSelectedItem(b);
                            setModalType('booking');
                          }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* TAB 4: PAYMENTS */}
          {activeTab === 'payments' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Booking ID</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Platform Cut</th>
                  <th>Gateway</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions
                  .filter((t) => (statusFilter === 'ALL' ? true : t.status === statusFilter))
                  .filter((t) =>
                    searchTerm
                      ? t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        t.bookingId?.toLowerCase().includes(searchTerm.toLowerCase())
                      : true
                  )
                  .map((t) => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{t.id}</td>
                      <td>{t.bookingId}</td>
                      <td>
                        <span
                          style={{
                            background:
                              t.type === 'BOOKING_PAYMENT'
                                ? '#ecfdf5'
                                : t.type === 'COMMISSION'
                                ? '#f5f3ff'
                                : '#eff6ff',
                            color:
                              t.type === 'BOOKING_PAYMENT'
                                ? '#059669'
                                : t.type === 'COMMISSION'
                                ? '#7c3aed'
                                : '#2563eb',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(t.amount)}</td>
                  <td style={{ color: '#7c3aed', fontWeight: 600 }}>
                        Not configured
                      </td>
                      <td>{t.paymentMethod || '—'}</td>
                      <td style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                        {formatDate(t.date)}
                      </td>
                      <td>
                        <Badge variant={t.status === 'Success' ? 'success' : 'warning'}>
                          {t.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* TAB 5: REFUNDS */}
          {activeTab === 'refunds' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking Reference</th>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {refunds
                  .filter((r) => (statusFilter === 'ALL' ? true : r.status.toLowerCase() === statusFilter.toLowerCase() || (statusFilter === 'Pending' && r.status === 'REQUESTED') || (statusFilter === 'Processed' && r.status === 'PAID')))
                  .filter((r) =>
                    searchTerm
                      ? String(r.id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                        r.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        r.bookingId?.toLowerCase().includes(searchTerm.toLowerCase())
                      : true
                  )
                  .map((r) => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{r.bookingId}</td>
                      <td style={{ color: '#7c3aed' }}>{r.id}</td>
                      <td>{r.customerName}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(r.amount)}</td>
                      <td style={{ maxWidth: '240px', fontSize: '0.82rem', color: '#4b5563' }}>
                        {r.reason}
                      </td>
                      <td>
                        <Badge
                          variant={
                            r.status === 'APPROVED'
                              ? 'success'
                              : r.status === 'PAID'
                              ? 'info'
                              : r.status === 'REQUESTED'
                              ? 'warning'
                              : 'danger'
                          }
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          {r.status === 'REQUESTED' ? (
                            <>
                              <button
                                className="zorevi-btn zorevi-btn--primary"
                                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                                onClick={() => handleRefundAction(r.id, 'APPROVE')}
                              >
                                Approve
                              </button>
                              <button
                                className="zorevi-btn zorevi-btn--outline"
                                style={{ padding: '4px 8px', fontSize: '0.72rem', color: '#ef4444' }}
                                onClick={() => handleRefundAction(r.id, 'REJECT')}
                              >
                                Reject
                              </button>
                            </>
                          ) : r.status === 'APPROVED' ? <button className="zorevi-btn zorevi-btn--primary" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handleRefundAction(r.id, 'MARK_PAID')}>Record Paid</button> : <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{r.providerReference || r.status}</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeTab === 'payouts' && (
            <table className="zorevi-admin-table">
              <thead><tr><th>Booking</th><th>Designer</th><th>Gross</th><th>Commission</th><th>Net payout</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{payouts.map((p) => <tr key={p.id}><td>{p.bookingReference}</td><td>{p.designerName}</td><td>{formatCurrency(p.grossAmount)}</td><td>{formatCurrency(p.commissionAmount)}</td><td>{formatCurrency(p.netAmount)}</td><td><Badge variant={p.status === 'PAID' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'warning'}>{p.status}</Badge></td><td>{p.status === 'REQUESTED' ? <><button className="zorevi-btn zorevi-btn--primary" onClick={() => handlePayoutAction(p.id, 'APPROVE')}>Approve</button> <button className="zorevi-btn zorevi-btn--outline" onClick={() => handlePayoutAction(p.id, 'REJECT')}>Reject</button></> : p.status === 'APPROVED' ? <button className="zorevi-btn zorevi-btn--primary" onClick={() => handlePayoutAction(p.id, 'MARK_PAID')}>Record Paid</button> : (p.providerReference || p.status)}</td></tr>)}</tbody>
            </table>
          )}
        </div>
      </div>

      {/* Item Management Modal */}
      {selectedItem && (
        <Modal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title={`Manage ${modalType?.toUpperCase()}: ${selectedItem.name || selectedItem.id}`}
        >
          <div style={{ padding: '10px 0' }}>
            {modalType === 'customer' && (
              <div>
                <p style={{ margin: '0 0 12px 0', color: '#4b5563' }}>
                  Manage account status and safety flags for <strong>{selectedItem.name}</strong>.
                </p>
                <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
                  <div><strong>Email:</strong> {selectedItem.email}</div>
                  <div style={{ marginTop: '6px' }}><strong>Phone:</strong> {selectedItem.phone}</div>
                  <div style={{ marginTop: '6px' }}><strong>Total Bookings:</strong> {selectedItem.totalBookings ?? '—'}</div>
                  <div style={{ marginTop: '6px' }}><strong>Status:</strong> {selectedItem.status || 'Active'}</div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => handleToggleCustomerStatus(selectedItem.id, selectedItem.status)}
                    style={{ color: selectedAccountSuspended ? '#10b981' : '#ef4444' }}
                  >
                    {selectedAccountSuspended ? 'Activate Account' : 'Suspend Account'}
                  </button>
                  <button
                    className="zorevi-btn zorevi-btn--primary"
                    onClick={() => setSelectedItem(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {modalType === 'designer' && (
              <div>
                <p style={{ margin: '0 0 12px 0', color: '#4b5563' }}>
                  Overview and commission settings for <strong>{selectedItem.name}</strong>.
                </p>
                <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
                  <div><strong>Brand:</strong> {selectedItem.brandName}</div>
                  <div style={{ marginTop: '6px' }}><strong>City:</strong> {selectedItem.city}</div>
                  <div style={{ marginTop: '6px' }}><strong>Rating:</strong> ★ {selectedItem.rating}</div>
                  <div style={{ marginTop: '6px' }}><strong>Platform Commission:</strong> Not configured</div>
                  <div style={{ marginTop: '6px' }}><strong>Starting Rate:</strong> {selectedItem.startingPrice == null ? '—' : formatCurrency(selectedItem.startingPrice)}</div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button className="zorevi-btn zorevi-btn--outline" onClick={() => handleToggleCustomerStatus(selectedItem.id, selectedItem.status)} style={{ color: selectedAccountSuspended ? '#10b981' : '#ef4444' }}>
                    {selectedAccountSuspended ? 'Reactivate Designer' : 'Suspend Designer'}
                  </button>
                  <button
                    className="zorevi-btn zorevi-btn--primary"
                    onClick={() => setSelectedItem(null)}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {modalType === 'booking' && (
              <div>
                <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
                  <div><strong>Booking ID:</strong> {selectedItem.id}</div>
                  <div style={{ marginTop: '6px' }}><strong>Service:</strong> {selectedItem.serviceTitle}</div>
                  <div style={{ marginTop: '6px' }}><strong>Customer:</strong> {selectedItem.customerName}</div>
                  <div style={{ marginTop: '6px' }}><strong>Designer:</strong> {selectedItem.designerName}</div>
                  <div style={{ marginTop: '6px' }}><strong>Total:</strong> {formatCurrency(selectedItem.totalAmount)}</div>
                  <div style={{ marginTop: '6px' }}><strong>Status:</strong> {selectedItem.status}</div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => {
                      addToast('Admin booking overrides are not connected to a server action.', 'error');
                      setSelectedItem(null);
                    }}
                  >
                    Force Complete
                  </button>
                  <button
                    className="zorevi-btn zorevi-btn--primary"
                    onClick={() => setSelectedItem(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminOperations;

