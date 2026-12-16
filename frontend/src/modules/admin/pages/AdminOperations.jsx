import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  Scissors,
  Calendar,
  CreditCard,
  RotateCcw,
  Search,
  Filter,
  Download,
  Clock,
  ShieldAlert,
  Bell,
  Eye,
  EyeOff,
  Percent,
  History,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils';
import { useApp } from '../../../context/AppContext';
import GlobalProfileImage from '../../../components/common/GlobalProfileImage';
import Badge from '../../../components/common/Badge';
import Modal from '../../../components/common/Modal';
import { ensureUniqueStylistImages } from '../../../utils/stylistImage';
import './AdminStyles.css';

const CUSTOMER_AVATARS = [
  '/images/customer-praveen.png',
  '/images/customer-neha.png',
  '/images/customer-karan.png',
  '/images/customer-pooja.png',
];

function customerAvatarFor(id, name) {
  const seed = String(id || name || '');
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  return CUSTOMER_AVATARS[Math.abs(hash) % CUSTOMER_AVATARS.length];
}

function bookingBadgeVariant(status) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'CONFIRMED') return 'success';
  if (normalized.includes('PENDING') || normalized === 'AWAITING_PAYMENT' || normalized === 'ALTERNATIVE_PROPOSED') return 'warning';
  if (normalized === 'COMPLETED') return 'info';
  return 'danger';
}

const AdminOperations = ({ initialTab }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useApp();

  const getInitialTab = () => {
    if (initialTab) return initialTab;
    const path = location.pathname;
    if (path.includes('/personal-stylists')) return 'designers';
    if (path.includes('/bookings')) return 'bookings';
    if (path.includes('/payments')) return 'payments';
    if (path.includes('/refunds')) return 'refunds';
    if (path.includes('/payouts')) return 'payouts';
    if (path.includes('/grace-cancellations')) return 'grace';
    if (path.includes('/no-shows')) return 'noshows';
    return 'customers';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loadingTab, setLoadingTab] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState(null); // 'customer' | 'designer' | 'booking'
  const [accountDetails, setAccountDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [summary, setSummary] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [designers, setDesigners] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [graceRecords, setGraceRecords] = useState([]);
  const [noShowRecords, setNoShowRecords] = useState([]);
  const [commissionRate, setCommissionRate] = useState(5);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [actionDialog, setActionDialog] = useState(null);
  const [dialogForm, setDialogForm] = useState({
    bookingReference: '',
    amount: '',
    reason: '',
    providerReference: '',
    commissionAmount: '',
    title: '',
    message: '',
    commissionRate: '5',
  });

  useEffect(() => {
    setActiveTab(getInitialTab());
    setSearchTerm('');
    setStatusFilter('ALL');
  }, [initialTab, location.pathname]);

  const loadSummary = useCallback(() => {
    apiClient.get('/admin/dashboard/operations/summary')
      .then(({ data }) => {
        if (data) setSummary(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadSummary();
    apiClient.get('/admin/catalog/settings/commission')
      .then(({ data }) => {
        if (data?.standardRate != null) setCommissionRate(Number(data.standardRate));
      })
      .catch(() => {});
  }, [loadSummary, reloadTick]);

  useEffect(() => {
    let active = true;
    setLoadingTab(true);

    if (activeTab === 'grace') {
      apiClient.get('/admin/dashboard/grace-cancellations')
        .then(({ data }) => { if (active) setGraceRecords(Array.isArray(data) ? data : []); })
        .catch((error) => { if (active) addToast(error.message || 'Could not load grace-period cancellations.', 'error'); })
        .finally(() => { if (active) setLoadingTab(false); });
      return () => { active = false; };
    }

    if (activeTab === 'noshows') {
      apiClient.get('/admin/dashboard/no-shows')
        .then(({ data }) => { if (active) setNoShowRecords(Array.isArray(data) ? data : []); })
        .catch((error) => { if (active) addToast(error.message || 'Could not load no-show records.', 'error'); })
        .finally(() => { if (active) setLoadingTab(false); });
      return () => { active = false; };
    }

    if (activeTab === 'refunds' || activeTab === 'payouts') {
      const query = new URLSearchParams({ page: '0', size: '100', search: searchTerm, status: statusFilter });
      apiClient.get(`/admin/dashboard/${activeTab}?${query.toString()}`)
        .then(({ data }) => {
          if (!active || !Array.isArray(data?.items)) return;
          if (activeTab === 'refunds') setRefunds(data.items.map((r) => ({ ...r, id: r.id, bookingId: r.bookingReference })));
          else setPayouts(data.items);
        })
        .catch((error) => { if (active) addToast(error.message || `Could not load ${activeTab}.`, 'error'); })
        .finally(() => { if (active) setLoadingTab(false); });
      return () => { active = false; };
    }

    const type = activeTab.toUpperCase();
    const query = new URLSearchParams({ type, page: '0', size: '100', search: searchTerm, status: statusFilter });
    apiClient.get(`/admin/dashboard/operations?${query.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        const items = Array.isArray(data?.items) ? data.items : [];
        if (activeTab === 'customers') {
          setCustomers(items.map((row) => ({
            id: row.id,
            code: row.title || row.detail || row.id,
            name: row.name,
            email: row.email,
            phone: row.phone || 'Not provided',
            city: row.city || 'Not set',
            specializations: Array.isArray(row.specializations) ? row.specializations : [],
            joinedOn: row.createdAt ? formatDate(row.createdAt) : '—',
            totalBookings: row.totalBookings ?? 0,
            totalSpent: row.totalAmount ?? row.amount ?? 0,
            emailVerified: row.verified !== false,
            avatar: customerAvatarFor(row.id, row.name),
            status: row.status === 'ACTIVE' ? 'Active' : 'Suspended',
          })));
        }
        if (activeTab === 'designers') {
          const mappedDesigners = items.map((row) => ({
            id: row.id,
            code: row.detail || row.id,
            name: row.name,
            email: row.email,
            phone: row.phone || 'Not provided',
            city: row.city || 'Not set',
            brandName: row.title || 'Personal Stylist',
            specializations: Array.isArray(row.specializations) ? row.specializations : [],
            experience: row.experience || 'Experience not added',
            rating: row.rating != null ? Number(row.rating) : 0,
            reviewCount: row.reviewCount ?? 0,
            totalBookings: row.totalBookings ?? 0,
            revenue: row.totalAmount ?? 0,
            startingPrice: row.startingPrice ?? row.amount ?? null,
            image: row.avatar || '',
            avatar: row.avatar || '',
            directoryActive: row.directoryActive !== false,
            isVerified: row.status === 'ACTIVE' && row.directoryActive !== false,
            status: row.status || 'ACTIVE',
          }));
          setDesigners(ensureUniqueStylistImages(mappedDesigners));
        }
        if (activeTab === 'bookings') {
          setBookings(items.map((row) => ({
            id: row.id,
            customerName: row.name,
            customerEmail: row.email,
            customerPhone: row.phone || 'Not provided',
            designerName: row.counterpartyName || row.role,
            designerPhone: row.counterpartyPhone || '',
            city: row.city || '—',
            serviceTitle: row.detail,
            occasion: row.title,
            date: row.scheduledDate || row.createdAt,
            time: row.startTime || '',
            totalAmount: row.amount || 0,
            paidTotal: row.totalAmount || 0,
            status: row.status,
            paymentStatus: row.paymentStatus,
            cancellationType: row.cancellationType,
            refundStatus: row.refundStatus,
          })));
        }
        if (activeTab === 'payments') {
          setTransactions(items.map((row) => ({
            id: row.id,
            bookingId: row.bookingReference,
            customerName: row.name,
            customerEmail: row.email,
            type: `${row.role || 'SESSION'} payment`,
            amount: row.amount || 0,
            paymentMethod: row.detail,
            date: row.createdAt,
            status: row.status === 'SUCCEEDED' ? 'Success' : row.status,
          })));
        }
      })
      .catch((error) => { if (active) addToast(error.message || 'Could not load admin records.', 'error'); })
      .finally(() => { if (active) setLoadingTab(false); });

    return () => { active = false; };
  }, [activeTab, searchTerm, statusFilter, reloadTick, addToast]);

  const openAccountModal = async (item, type) => {
    setSelectedItem(item);
    setModalType(type);
    setAccountDetails(null);
    setLoadingDetails(true);
    try {
      const { data } = await apiClient.get(`/admin/dashboard/accounts/${encodeURIComponent(item.id)}/details`);
      setAccountDetails(data);
    } catch {
      setAccountDetails(null);
    } finally {
      setLoadingDetails(false);
    }
  };

  const openAuditModal = async () => {
    setShowAuditModal(true);
    try {
      const { data } = await apiClient.get('/admin/dashboard/audit-logs?page=0&size=25');
      setAuditLogs(Array.isArray(data?.items) ? data.items : []);
    } catch (error) {
      addToast(error.message || 'Could not load admin audit logs.', 'error');
    }
  };

  const handleExport = async (type) => {
    try {
      const key = ({ customers: 'ACCOUNTS', designers: 'ACCOUNTS', bookings: 'BOOKINGS', payments: 'PAYMENTS', refunds: 'REFUNDS', payouts: 'PAYOUTS' })[type] || 'BOOKINGS';
      const { data } = await apiClient.get(`/admin/dashboard/reports/${key}`);
      const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `zorevi-${key.toLowerCase()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      addToast(`${key} report downloaded.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not export report.', 'error');
    }
  };

  const handleToggleAccountStatus = async (id, currentStatus, customReason) => {
    try {
      const enabled = String(currentStatus).toUpperCase() === 'SUSPENDED';
      await apiClient.patch(`/admin/dashboard/accounts/${encodeURIComponent(id)}/status`, {
        enabled,
        reason: customReason || (enabled ? 'Reactivated by admin' : 'Suspended by admin'),
      });
      const nextCustomerStatus = enabled ? 'Active' : 'Suspended';
      setCustomers((rows) => rows.map((row) => (row.id === id ? { ...row, status: nextCustomerStatus } : row)));
      setDesigners((rows) => rows.map((row) => (row.id === id
        ? { ...row, status: enabled ? (row.directoryActive ? 'ACTIVE' : 'INACTIVE') : 'SUSPENDED', isVerified: enabled && row.directoryActive }
        : row)));
      setSelectedItem((row) => (row?.id === id
        ? { ...row, status: modalType === 'customer' ? nextCustomerStatus : (enabled ? 'ACTIVE' : 'SUSPENDED') }
        : row));
      setAccountDetails((prev) => (prev?.id === id ? { ...prev, enabled } : prev));
      setReloadTick((v) => v + 1);
      addToast(`Account ${enabled ? 'reactivated' : 'suspended'}.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not update account status.', 'error');
    }
  };

  const handleToggleDesignerVisibility = async (id, nextActive, customReason = '') => {
    try {
      await apiClient.patch(`/admin/dashboard/personal-stylists/${encodeURIComponent(id)}/visibility`, {
        active: nextActive,
        reason: customReason || (nextActive ? 'Listed by admin' : 'Temporarily hidden from directory by admin'),
      });
      setDesigners((rows) => rows.map((row) => (row.id === id
        ? {
          ...row,
          directoryActive: nextActive,
          isVerified: row.status !== 'SUSPENDED' && nextActive,
          status: row.status === 'SUSPENDED' ? 'SUSPENDED' : (nextActive ? 'ACTIVE' : 'INACTIVE'),
        }
        : row)));
      setSelectedItem((row) => (row?.id === id ? { ...row, directoryActive: nextActive, isVerified: nextActive } : row));
      setAccountDetails((prev) => (prev?.id === id ? { ...prev, directoryActive: nextActive } : prev));
      addToast(nextActive ? 'Personal stylist profile listed in marketplace.' : 'Personal stylist profile hidden from public discovery.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not update personal stylist directory visibility.', 'error');
    }
  };

  const handleRefundAction = async (id, action) => {
    if (action === 'MARK_PAID') {
      setDialogForm({ bookingReference: '', amount: '', reason: '', providerReference: `DEMO-REF-${Date.now()}`, commissionAmount: '', title: '', message: '', commissionRate: String(commissionRate) });
      setActionDialog({ type: 'MARK_REFUND_PAID', id });
      return;
    }
    try {
      const { data } = await apiClient.patch(`/admin/dashboard/refunds/${encodeURIComponent(id)}`, { action });
      setRefunds((rows) => rows.map((row) => (row.id === id ? { ...data, bookingId: data.bookingReference } : row)));
      setReloadTick((v) => v + 1);
      addToast(`Refund updated to ${data.status}.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not update refund.', 'error');
    }
  };

  const handleRetryRefund = async (id) => {
    try {
      const { data } = await apiClient.post(`/admin/dashboard/refunds/${encodeURIComponent(id)}/retry`, {});
      setRefunds((rows) => rows.map((row) => (row.id === id ? { ...data, bookingId: data.bookingReference } : row)));
      addToast(`Failed refund retried -> ${data.status}.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not retry refund.', 'error');
    }
  };

  const handlePayoutAction = async (id, action) => {
    if (action === 'MARK_PAID') {
      setDialogForm({ bookingReference: '', amount: '', reason: '', providerReference: `DEMO-PAYOUT-${Date.now()}`, commissionAmount: '', title: '', message: '', commissionRate: String(commissionRate) });
      setActionDialog({ type: 'MARK_PAYOUT_PAID', id });
      return;
    }
    try {
      const { data } = await apiClient.patch(`/admin/dashboard/payouts/${encodeURIComponent(id)}`, { action });
      setPayouts((rows) => rows.map((row) => (row.id === id ? data : row)));
      setReloadTick((v) => v + 1);
      addToast(`Payout updated to ${data.status}.`, 'success');
    } catch (error) {
      addToast(error.message || 'Could not update payout.', 'error');
    }
  };

  const handleVerifyNoShow = async (bookingReference, confirmNoShow, refundCustomerInstead = false) => {
    try {
      await apiClient.post(`/admin/dashboard/bookings/${encodeURIComponent(bookingReference)}/no-show-verify`, {
        confirmNoShow,
        deductCommission: false,
        refundCustomerInstead,
        note: confirmNoShow ? 'Verified by Admin after 30-min grace window' : 'Admin exception: dismissed',
      });
      const { data } = await apiClient.get('/admin/dashboard/no-shows');
      setNoShowRecords(Array.isArray(data) ? data : []);
      setReloadTick((v) => v + 1);
      addToast(confirmNoShow ? 'No-show outcome verified.' : 'No-show exception recorded.', 'success');
    } catch (error) {
      addToast(error.message || 'Could not verify no-show.', 'error');
    }
  };

  const createRefund = () => {
    setDialogForm({ bookingReference: '', amount: '', reason: '', providerReference: '', commissionAmount: '', title: '', message: '', commissionRate: String(commissionRate) });
    setActionDialog({ type: 'CREATE_REFUND' });
  };

  const createPayout = () => {
    setDialogForm({ bookingReference: '', amount: '', reason: '', providerReference: '', commissionAmount: '0', title: '', message: '', commissionRate: String(commissionRate) });
    setActionDialog({ type: 'CREATE_PAYOUT' });
  };

  const handleDialogSubmit = async (e) => {
    e.preventDefault();
    if (!actionDialog) return;
    try {
      if (actionDialog.type === 'MARK_REFUND_PAID') {
        const { data } = await apiClient.patch(`/admin/dashboard/refunds/${encodeURIComponent(actionDialog.id)}`, {
          action: 'MARK_PAID',
          providerReference: dialogForm.providerReference,
        });
        setRefunds((rows) => rows.map((row) => (row.id === actionDialog.id ? { ...data, bookingId: data.bookingReference } : row)));
        addToast('Demo refund recorded as paid.', 'success');
      } else if (actionDialog.type === 'MARK_PAYOUT_PAID') {
        const { data } = await apiClient.patch(`/admin/dashboard/payouts/${encodeURIComponent(actionDialog.id)}`, {
          action: 'MARK_PAID',
          providerReference: dialogForm.providerReference,
        });
        setPayouts((rows) => rows.map((row) => (row.id === actionDialog.id ? data : row)));
        addToast('Simulated payout marked paid.', 'success');
      } else if (actionDialog.type === 'CREATE_REFUND') {
        const { data } = await apiClient.post('/admin/dashboard/refunds', {
          bookingReference: dialogForm.bookingReference,
          amount: Number(dialogForm.amount),
          reason: dialogForm.reason,
        });
        setRefunds((rows) => [{ ...data, bookingId: data.bookingReference }, ...rows]);
        addToast('Refund request created.', 'success');
      } else if (actionDialog.type === 'CREATE_PAYOUT') {
        const { data } = await apiClient.post('/admin/dashboard/payouts', {
          bookingReference: dialogForm.bookingReference,
          commissionAmount: Number(dialogForm.commissionAmount || 0),
        });
        setPayouts((rows) => [data, ...rows]);
        addToast('Simulated payout request created.', 'success');
      } else if (actionDialog.type === 'CANCEL_OVERRIDE') {
        await apiClient.post(`/admin/dashboard/bookings/${encodeURIComponent(actionDialog.bookingReference)}/cancel-override`, {
          reason: dialogForm.reason,
          refundMethod: 'BANK',
        });
        addToast('Admin cancellation override recorded and audited.', 'success');
      } else if (actionDialog.type === 'SEND_NOTICE') {
        await apiClient.post(`/admin/dashboard/accounts/${encodeURIComponent(actionDialog.id)}/notify`, {
          title: dialogForm.title,
          message: dialogForm.message,
        });
        addToast(`Notification sent to ${actionDialog.targetName}.`, 'success');
      } else if (actionDialog.type === 'UPDATE_COMMISSION') {
        const nextRate = Number(dialogForm.commissionRate);
        await apiClient.put('/admin/catalog/settings/commission', { standardRate: nextRate });
        setCommissionRate(nextRate);
        addToast(`Platform commission updated to ${nextRate}%.`, 'success');
      }
      setReloadTick((v) => v + 1);
      setActionDialog(null);
    } catch (error) {
      addToast(error.message || 'Admin operation failed.', 'error');
    }
  };

  const selectedAccountSuspended = String(selectedItem?.status).toUpperCase() === 'SUSPENDED';

  const tabItems = useMemo(() => [
    { id: 'customers', label: 'Customers', icon: Users, count: summary?.customers ?? customers.length },
    { id: 'designers', label: 'Personal Stylists', icon: Scissors, count: summary?.designers ?? designers.length },
    { id: 'bookings', label: 'Bookings', icon: Calendar, count: summary?.bookings ?? bookings.length },
    { id: 'payments', label: 'ZorWallet Payments', icon: CreditCard, count: summary?.payments ?? transactions.length },
    { id: 'refunds', label: 'Refunds', icon: RotateCcw, count: summary?.refunds ?? refunds.length },
    { id: 'payouts', label: 'Payouts', icon: CreditCard, count: summary?.payouts ?? payouts.length },
    { id: 'grace', label: '10-Min Grace Audits', icon: Clock, count: summary?.graceCancellations ?? graceRecords.length },
    { id: 'noshows', label: 'No-Show Verification', icon: ShieldAlert, count: summary?.noShows ?? noShowRecords.length },
  ], [summary, customers.length, designers.length, bookings.length, transactions.length, refunds.length, payouts.length, graceRecords.length, noShowRecords.length]);

  const adminCapabilitiesHint = useMemo(() => {
    if (activeTab === 'customers') {
      return 'Customer Actions: Inspect contact info, style preferences, booking history & spend • Send direct notices • Suspend or reactivate accounts • Jump to customer bookings.';
    }
    if (activeTab === 'designers') {
      return 'Personal Stylist Actions: Inspect city, specializations, ratings, bookings & earnings • Toggle public marketplace visibility • Suspend or reactivate stylists • Send notices • Review applications.';
    }
    if (activeTab === 'bookings') {
      return 'Booking Actions: Inspect schedule, customer/stylist contact, payment & refund state • Trigger Admin Cancellation Override with automatic audit logging.';
    }
    if (activeTab === 'refunds') {
      return 'Refund Actions: Create manual refund reconciliation • Approve or reject requested refunds • Record demo payout reference • Safely retry failed refunds.';
    }
    if (activeTab === 'payouts') {
      return `Payout Actions: Approve or reject stylist payout requests (${commissionRate}% Zorevi commission) • Record simulated transfer references • Create payout records.`;
    }
    if (activeTab === 'noshows') {
      return 'No-Show Actions: Verify reported customer no-shows after the 30-min grace window or record Admin exceptions.';
    }
    return 'Platform Operations: Live database records across accounts, sessions, payments, refunds, payouts, and immutable admin audit logs.';
  }, [activeTab, commissionRate]);

  return (
    <div className="zorevi-admin-dash">
      {/* Top Banner / Header */}
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Marketplace Operations</h1>
          <p className="zorevi-admin-dash__sub">
            Manage customer and personal stylist accounts, bookings, ZorWallet payments, refunds, payouts, and admin audits.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--outline"
            onClick={() => {
              setDialogForm((prev) => ({ ...prev, commissionRate: String(commissionRate) }));
              setActionDialog({ type: 'UPDATE_COMMISSION' });
            }}
          >
            <Percent size={15} /> Commission: {commissionRate}%
          </button>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--outline"
            onClick={openAuditModal}
          >
            <History size={15} /> Audit Logs
          </button>
          <button
            type="button"
            className="zorevi-btn zorevi-btn--outline"
            onClick={() => handleExport(activeTab)}
          >
            <Download size={16} /> Export {activeTab.toUpperCase()}
          </button>
          {activeTab === 'refunds' && <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={createRefund}>New Refund</button>}
          {activeTab === 'payouts' && <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={createPayout}>New Payout</button>}
        </div>
      </div>

      {/* Admin Capabilities Summary Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          padding: '12px 16px',
          marginBottom: '16px',
          borderRadius: '14px',
          background: '#faf5ff',
          border: '1px solid #e9d5ff',
          color: '#4c1d95',
          fontSize: '0.83rem',
          fontWeight: 500,
        }}
      >
        <span>{adminCapabilitiesHint}</span>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/admin/verification" style={{ color: '#6d28d9', fontWeight: 700, textDecoration: 'none' }}>
            Verification Queue ({summary?.pendingApplications ?? 0}) →
          </Link>
          <Link to="/admin/partners" style={{ color: '#6d28d9', fontWeight: 700, textDecoration: 'none' }}>
            Partners &amp; Offers →
          </Link>
          <Link to="/admin/support" style={{ color: '#6d28d9', fontWeight: 700, textDecoration: 'none' }}>
            Support &amp; Reviews →
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #e5e7eb',
          marginBottom: '20px',
          overflowX: 'auto',
        }}
      >
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => {
                if (tab.id === 'grace') navigate('/admin/grace-cancellations');
                else if (tab.id === 'noshows') navigate('/admin/no-shows');
                else navigate(`/admin/${tab.id}`);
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
                whiteSpace: 'nowrap',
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
                  fontWeight: 700,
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
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px' }}>
          <Search size={18} color="#9ca3af" />
          <input
            id="admin-operations-search"
            name="search"
            aria-label={`Search ${activeTab}`}
            type="text"
            placeholder={`Search ${activeTab} by name, ID, city, phone or email...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              fontSize: '0.9rem',
              color: '#1e1b4b',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#6b7280' }}>
            <Filter size={16} /> Status:
          </div>
          <select
            id="admin-operations-status-filter"
            name="statusFilter"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              fontSize: '0.85rem',
              color: '#374151',
              outline: 'none',
            }}
          >
            <option value="ALL">All Statuses</option>
            {activeTab === 'customers' && (
              <>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </>
            )}
            {activeTab === 'designers' && (
              <>
                <option value="ACTIVE">Active &amp; Listed</option>
                <option value="INACTIVE">Hidden from Directory</option>
                <option value="SUSPENDED">Suspended</option>
              </>
            )}
            {activeTab === 'bookings' && (
              <>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="AWAITING_PAYMENT">Awaiting Payment</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </>
            )}
            {activeTab === 'payments' && (
              <>
                <option value="SUCCEEDED">Succeeded</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </>
            )}
            {activeTab === 'refunds' && (
              <>
                <option value="REQUESTED">Requested</option>
                <option value="APPROVED">Approved</option>
                <option value="PAID">Paid</option>
                <option value="FAILED">Failed</option>
                <option value="REJECTED">Rejected</option>
              </>
            )}
            {activeTab === 'payouts' && (
              <>
                <option value="REQUESTED">Requested</option>
                <option value="APPROVED">Approved</option>
                <option value="PAID">Paid</option>
                <option value="REJECTED">Rejected</option>
              </>
            )}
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
                {customers.map((cust) => (
                  <tr key={cust.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <GlobalProfileImage
                          userId={cust.id}
                          fallbackImage={cust.avatar}
                          alt={cust.name}
                          style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{cust.name}</div>
                          <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>{cust.code}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{cust.email}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{cust.phone}</div>
                    </td>
                    <td>{cust.city}</td>
                    <td>{cust.joinedOn}</td>
                    <td style={{ fontWeight: 600 }}>{cust.totalBookings}</td>
                    <td style={{ fontWeight: 700, color: '#1e1b4b' }}>
                      {formatCurrency(cust.totalSpent)}
                    </td>
                    <td>
                      <Badge variant={cust.status === 'Active' ? 'success' : 'danger'}>
                        {cust.status}
                      </Badge>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="zorevi-btn zorevi-btn--outline"
                        style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                        onClick={() => openAccountModal(cust, 'customer')}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {!loadingTab && customers.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No matching customer accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 2: DESIGNERS */}
          {activeTab === 'designers' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Personal Stylist</th>
                  <th>Specialization</th>
                  <th>Experience &amp; City</th>
                  <th>Rating</th>
                  <th>Total Bookings</th>
                  <th>Verification</th>
                  <th>Commission / Rate</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {designers.map((des) => (
                  <tr key={des.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <GlobalProfileImage
                          userId={des.id}
                          fallbackImage={des.cardImage || des.avatar || '/images/aarohi-portrait.png'}
                          alt={des.name}
                          style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center 20%' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{des.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                            {des.brandName} {des.code ? `• ${des.code}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {des.specializations.length > 0 ? (
                          des.specializations.slice(0, 2).map((s) => (
                            <span
                              key={s}
                              style={{
                                background: '#f5f3ff',
                                color: '#7c3aed',
                                fontSize: '0.72rem',
                                padding: '2px 7px',
                                borderRadius: '6px',
                                fontWeight: 600,
                              }}
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: '0.76rem', color: '#9ca3af' }}>General Styling</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>{des.experience}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{des.city}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#f59e0b' }}>
                        ★ {des.rating > 0 ? des.rating : 'New'}{' '}
                        <span style={{ color: '#6b7280', fontSize: '0.75rem', fontWeight: 500 }}>
                          ({des.reviewCount})
                        </span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{des.totalBookings}</td>
                    <td>
                      <Badge
                        variant={
                          des.status === 'SUSPENDED'
                            ? 'danger'
                            : des.directoryActive
                              ? 'success'
                              : 'warning'
                        }
                      >
                        {des.status === 'SUSPENDED'
                          ? 'Suspended'
                          : des.directoryActive
                            ? 'Verified'
                            : 'Hidden'}
                      </Badge>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#7c3aed' }}>{commissionRate}%</div>
                      <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>
                        {des.startingPrice != null ? `Base ${formatCurrency(des.startingPrice)}` : '—'}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="zorevi-btn zorevi-btn--outline"
                        style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                        onClick={() => openAccountModal(des, 'designer')}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {!loadingTab && designers.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No matching personal stylists found.
                    </td>
                  </tr>
                )}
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
                  <th>Personal Stylist</th>
                  <th>Service &amp; Date</th>
                  <th>Amount &amp; Payment</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700, color: '#7c3aed', fontFamily: 'monospace' }}>{b.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.customerName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{b.customerPhone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.designerName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{b.city}</div>
                    </td>
                    <td>
                      <div>{b.serviceTitle}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        {formatDate(b.date)}{b.time ? ` • ${b.time}` : ''}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{formatCurrency(b.totalAmount)}</div>
                      <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{b.paymentStatus}</div>
                    </td>
                    <td>
                      <Badge variant={bookingBadgeVariant(b.status)}>{b.status}</Badge>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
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
                {!loadingTab && bookings.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No matching booking records found.
                    </td>
                  </tr>
                )}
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
                  <th>Customer</th>
                  <th>Stage</th>
                  <th>Amount</th>
                  <th>Platform Cut</th>
                  <th>Gateway</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '0.78rem' }}>{t.id}</td>
                    <td style={{ fontWeight: 600, color: '#7c3aed' }}>{t.bookingId}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.customerName}</div>
                      <div style={{ fontSize: '0.73rem', color: '#6b7280' }}>{t.customerEmail}</div>
                    </td>
                    <td>
                      <span
                        style={{
                          background: '#f5f3ff',
                          color: '#7c3aed',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(t.amount)}</td>
                    <td style={{ color: '#7c3aed', fontWeight: 600 }}>
                      {commissionRate}% ({formatCurrency((Number(t.amount || 0) * commissionRate) / 100)})
                    </td>
                    <td>{t.paymentMethod || '—'}</td>
                    <td style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                      {formatDate(t.date)}
                    </td>
                    <td>
                      <Badge variant={t.status === 'Success' ? 'success' : t.status === 'FAILED' ? 'danger' : 'warning'}>
                        {t.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {!loadingTab && transactions.length === 0 && (
                  <tr>
                    <td colSpan="9" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No payment records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 5: REFUNDS */}
          {activeTab === 'refunds' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking Reference</th>
                  <th>Refund ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{r.bookingId}</td>
                    <td style={{ color: '#7c3aed', fontSize: '0.78rem' }}>{r.id}</td>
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
                              type="button"
                              className="zorevi-btn zorevi-btn--primary"
                              style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                              onClick={() => handleRefundAction(r.id, 'APPROVE')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="zorevi-btn zorevi-btn--outline"
                              style={{ padding: '4px 8px', fontSize: '0.72rem', color: '#ef4444' }}
                              onClick={() => handleRefundAction(r.id, 'REJECT')}
                            >
                              Reject
                            </button>
                          </>
                        ) : r.status === 'APPROVED' ? (
                          <button
                            type="button"
                            className="zorevi-btn zorevi-btn--primary"
                            style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                            onClick={() => handleRefundAction(r.id, 'MARK_PAID')}
                          >
                            Record Demo Paid
                          </button>
                        ) : r.status === 'FAILED' ? (
                          <button
                            type="button"
                            className="zorevi-btn zorevi-btn--primary"
                            style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#D97706' }}
                            onClick={() => handleRetryRefund(r.id)}
                          >
                            Retry Refund
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{r.providerReference || r.status}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loadingTab && refunds.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No refund requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 6: PAYOUTS */}
          {activeTab === 'payouts' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Personal Stylist</th>
                  <th>Gross</th>
                  <th>Commission ({commissionRate}%)</th>
                  <th>Net payout</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>{p.bookingReference}</td>
                    <td>{p.designerName}</td>
                    <td>{formatCurrency(p.grossAmount)}</td>
                    <td>{formatCurrency(p.commissionAmount)}</td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(p.netAmount)}</td>
                    <td>
                      <Badge variant={p.status === 'PAID' ? 'success' : p.status === 'REJECTED' ? 'danger' : 'warning'}>
                        {p.status}
                      </Badge>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {p.status === 'REQUESTED' ? (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button type="button" className="zorevi-btn zorevi-btn--primary" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handlePayoutAction(p.id, 'APPROVE')}>Approve</button>
                          <button type="button" className="zorevi-btn zorevi-btn--outline" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handlePayoutAction(p.id, 'REJECT')}>Reject</button>
                        </div>
                      ) : p.status === 'APPROVED' ? (
                        <button type="button" className="zorevi-btn zorevi-btn--primary" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handlePayoutAction(p.id, 'MARK_PAID')}>Record Simulated Paid</button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{p.providerReference || p.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!loadingTab && payouts.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ padding: 24, textAlign: 'center', color: '#6b7280' }}>
                      No payout requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 7: 10-MIN GRACE AUDITS */}
          {activeTab === 'grace' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Stylist</th>
                  <th>Advance</th>
                  <th>Paid At</th>
                  <th>Grace Deadline</th>
                  <th>Cancelled At</th>
                  <th>Refund Status</th>
                </tr>
              </thead>
              <tbody>
                {graceRecords.map((g) => (
                  <tr key={g.bookingReference}>
                    <td style={{ fontWeight: 700 }}>{g.bookingReference}</td>
                    <td>{g.customerName}</td>
                    <td>{g.designerName}</td>
                    <td>{formatCurrency(g.advanceAmount)}</td>
                    <td>{formatDateTime(g.advancePaidAt)}</td>
                    <td>{formatDateTime(g.cancellationGraceDeadline)}</td>
                    <td>{formatDateTime(g.cancelledAt)}</td>
                    <td><Badge variant={g.refundStatus === 'PAID' ? 'success' : 'info'}>{g.refundStatus}</Badge></td>
                  </tr>
                ))}
                {!loadingTab && graceRecords.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: 18, color: '#6b7280', textAlign: 'center' }}>
                      No 10-minute grace period cancellations recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 8: NO-SHOW VERIFICATION */}
          {activeTab === 'noshows' && (
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Stylist</th>
                  <th>Session</th>
                  <th>30-Min Grace Ends</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {noShowRecords.map((n) => (
                  <tr key={n.bookingReference}>
                    <td style={{ fontWeight: 700 }}>{n.bookingReference}</td>
                    <td>{n.customerName}</td>
                    <td>{n.designerName}</td>
                    <td>{n.scheduledDate} {n.startTime}</td>
                    <td>{n.noShowGraceDeadline ? formatDateTime(n.noShowGraceDeadline) : '—'}</td>
                    <td><Badge variant={n.noShowStatus === 'REPORTED' ? 'warning' : 'info'}>{n.noShowStatus}</Badge></td>
                    <td>
                      {n.noShowStatus === 'REPORTED' ? (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="zorevi-btn zorevi-btn--primary" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handleVerifyNoShow(n.bookingReference, true, false)}>Verify No-Show</button>
                          <button type="button" className="zorevi-btn zorevi-btn--outline" style={{ padding: '4px 8px', fontSize: '0.72rem' }} onClick={() => handleVerifyNoShow(n.bookingReference, false, false)}>Dismiss (Exception)</button>
                        </div>
                      ) : <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>{n.note || 'Reviewed'}</span>}
                    </td>
                  </tr>
                ))}
                {!loadingTab && noShowRecords.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ padding: 18, color: '#6b7280', textAlign: 'center' }}>
                      No active check-in or no-show verification cases.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Item Management Modal */}
      {selectedItem && (
        <Modal
          isOpen={Boolean(selectedItem)}
          onClose={() => { setSelectedItem(null); setAccountDetails(null); }}
          title={`Manage ${modalType?.toUpperCase()}: ${selectedItem.name || selectedItem.id}`}
          maxWidth="640px"
        >
          <div style={{ padding: '6px 0' }}>
            {(modalType === 'customer' || modalType === 'designer') && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px', padding: '12px 14px', background: '#f5f3ff', borderRadius: '14px', border: '1px solid #ede9fe' }}>
                  <GlobalProfileImage
                    userId={accountDetails?.id || selectedItem.id}
                    srcHint={accountDetails?.profileImageUrl || selectedItem.avatar}
                    fallbackImage={modalType === 'designer' ? '/images/aarohi-portrait.png' : '/images/customer-praveen.png'}
                    alt={selectedItem.name || 'Account'}
                    style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.14)' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#1e1b4b' }}>{accountDetails?.fullName || selectedItem.name}</div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{accountDetails?.email || selectedItem.email}</div>
                  </div>
                </div>
                <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '14px', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px 16px', fontSize: '0.86rem' }}>
                  <div><strong>Code:</strong> {accountDetails?.code || selectedItem.code || selectedItem.id}</div>
                  <div><strong>Email:</strong> {accountDetails?.email || selectedItem.email}</div>
                  <div><strong>Phone:</strong> {accountDetails?.phone || selectedItem.phone || 'Not provided'}</div>
                  <div><strong>City:</strong> {accountDetails?.city || selectedItem.city || 'Not set'}</div>
                  {modalType === 'customer' ? (
                    <>
                      <div><strong>Email Verified:</strong> {(accountDetails?.emailVerified ?? selectedItem.emailVerified) ? 'Yes' : 'No'}</div>
                      <div><strong>Account Status:</strong> {selectedItem.status}</div>
                      <div><strong>Bookings:</strong> {accountDetails?.totalBookings ?? selectedItem.totalBookings ?? 0} ({accountDetails?.completedBookings ?? 0} completed)</div>
                      <div><strong>Total Spent:</strong> {formatCurrency(accountDetails?.totalFinancialAmount ?? selectedItem.totalSpent ?? 0)}</div>
                    </>
                  ) : (
                    <>
                      <div><strong>Designation:</strong> {accountDetails?.title || selectedItem.brandName}</div>
                      <div><strong>Experience:</strong> {accountDetails?.experience || selectedItem.experience}</div>
                      <div><strong>Rating:</strong> ★ {accountDetails?.rating ?? selectedItem.rating ?? 0} ({accountDetails?.reviewCount ?? selectedItem.reviewCount ?? 0} reviews)</div>
                      <div><strong>Starting Rate:</strong> {(accountDetails?.startingPrice ?? selectedItem.startingPrice) != null ? formatCurrency(accountDetails?.startingPrice ?? selectedItem.startingPrice) : '—'}</div>
                      <div><strong>Bookings:</strong> {accountDetails?.totalBookings ?? selectedItem.totalBookings ?? 0} ({accountDetails?.completedBookings ?? 0} completed)</div>
                      <div><strong>Verified Revenue:</strong> {formatCurrency(accountDetails?.totalFinancialAmount ?? selectedItem.revenue ?? 0)}</div>
                      <div><strong>Commission Rate:</strong> {commissionRate}%</div>
                      <div><strong>Marketplace Visibility:</strong> {(accountDetails?.directoryActive ?? selectedItem.directoryActive) ? 'Listed' : 'Hidden'}</div>
                    </>
                  )}
                </div>

                {((accountDetails?.specializations || selectedItem.specializations || []).length > 0) && (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>
                      {modalType === 'designer' ? 'SPECIALIZATIONS' : 'STYLE PREFERENCES'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {(accountDetails?.specializations || selectedItem.specializations).map((tag) => (
                        <span key={tag} style={{ background: '#f5f3ff', color: '#7c3aed', fontSize: '0.76rem', fontWeight: 600, padding: '4px 10px', borderRadius: '999px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', marginBottom: '8px' }}>
                    RECENT BOOKINGS ({loadingDetails ? 'Loading…' : (accountDetails?.recentBookings?.length ?? 0)})
                  </div>
                  {accountDetails?.recentBookings?.length > 0 ? (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {accountDetails.recentBookings.map((rb) => (
                        <div key={rb.bookingReference} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '10px', fontSize: '0.82rem' }}>
                          <div>
                            <strong>{rb.bookingReference}</strong> • {rb.serviceName}
                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                              With {rb.counterpartyName} • {rb.scheduledDate || '—'} {rb.startTime || ''}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <strong>{formatCurrency(rb.amount)}</strong>
                            <div style={{ fontSize: '0.72rem', color: '#7c3aed', fontWeight: 700 }}>{rb.status}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : !loadingDetails ? (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b7280' }}>No bookings found for this account yet.</p>
                  ) : null}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end', borderTop: '1px solid #f3f4f6', paddingTop: '14px' }}>
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => {
                      const targetQuery = selectedItem.name || selectedItem.email;
                      setSelectedItem(null);
                      navigate('/admin/bookings');
                      setTimeout(() => setSearchTerm(targetQuery), 40);
                    }}
                  >
                    <Calendar size={14} /> View Bookings
                  </button>
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => {
                      setDialogForm((prev) => ({ ...prev, title: '', message: '' }));
                      setActionDialog({ type: 'SEND_NOTICE', id: selectedItem.id, targetName: selectedItem.name });
                    }}
                  >
                    <Bell size={14} /> Send Notice
                  </button>
                  {modalType === 'designer' && (
                    <button
                      type="button"
                      className="zorevi-btn zorevi-btn--outline"
                      onClick={() => handleToggleDesignerVisibility(selectedItem.id, !(accountDetails?.directoryActive ?? selectedItem.directoryActive))}
                    >
                      {(accountDetails?.directoryActive ?? selectedItem.directoryActive) ? <><EyeOff size={14} /> Hide Listing</> : <><Eye size={14} /> List in Marketplace</>}
                    </button>
                  )}
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--outline"
                    onClick={() => handleToggleAccountStatus(selectedItem.id, selectedItem.status)}
                    style={{ color: selectedAccountSuspended ? '#10b981' : '#ef4444' }}
                  >
                    {selectedAccountSuspended ? <><CheckCircle2 size={14} /> Reactivate Account</> : <><Ban size={14} /> Suspend Account</>}
                  </button>
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--primary"
                    onClick={() => { setSelectedItem(null); setAccountDetails(null); }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {modalType === 'booking' && (
              <div>
                <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'grid', gap: '8px', fontSize: '0.88rem' }}>
                  <div><strong>Booking ID:</strong> {selectedItem.id}</div>
                  <div><strong>Service:</strong> {selectedItem.serviceTitle} {selectedItem.occasion ? `(${selectedItem.occasion})` : ''}</div>
                  <div><strong>Customer:</strong> {selectedItem.customerName} • {selectedItem.customerPhone} ({selectedItem.customerEmail})</div>
                  <div><strong>Personal Stylist:</strong> {selectedItem.designerName} {selectedItem.designerPhone ? `• ${selectedItem.designerPhone}` : ''}</div>
                  <div><strong>City / Venue:</strong> {selectedItem.city}</div>
                  <div><strong>Schedule:</strong> {formatDate(selectedItem.date)}{selectedItem.time ? ` • ${selectedItem.time}` : ''}</div>
                  <div><strong>Agreed Amount:</strong> {formatCurrency(selectedItem.totalAmount)} • <strong>Paid:</strong> {formatCurrency(selectedItem.paidTotal)}</div>
                  <div><strong>Booking Status:</strong> {selectedItem.status} • <strong>Payment:</strong> {selectedItem.paymentStatus}</div>
                  {selectedItem.refundStatus && <div><strong>Refund Status:</strong> {selectedItem.refundStatus}</div>}
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="zorevi-btn zorevi-btn--outline"
                    style={{ color: '#DC2626' }}
                    onClick={() => {
                      const ref = selectedItem.id;
                      setSelectedItem(null);
                      setDialogForm((prev) => ({ ...prev, bookingReference: ref, amount: '', reason: 'Admin exception cancellation override', providerReference: '', commissionAmount: '' }));
                      setActionDialog({ type: 'CANCEL_OVERRIDE', bookingReference: ref });
                    }}
                  >
                    Admin Cancel Override
                  </button>
                  <button
                    type="button"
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

      {/* Audit Trail Modal */}
      {showAuditModal && (
        <Modal
          isOpen={showAuditModal}
          onClose={() => setShowAuditModal(false)}
          title="Recent Admin Action Audit Trail"
          maxWidth="720px"
        >
          <div style={{ maxHeight: '60vh', overflowY: 'auto', display: 'grid', gap: '10px' }}>
            {auditLogs.map((log) => (
              <div key={log.id} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #e5e7eb', background: '#fafafa', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontWeight: 700, color: '#1e1b4b' }}>
                  <span>{log.action} ({log.entityType}: {log.entityReference})</span>
                  <span style={{ color: '#6b7280', fontWeight: 500 }}>{formatDateTime(log.createdAt)}</span>
                </div>
                <div style={{ color: '#4b5563', marginTop: '4px' }}>Actor: {log.actorEmail}</div>
              </div>
            ))}
            {auditLogs.length === 0 && <p style={{ margin: 0, color: '#6b7280' }}>No audit entries recorded yet.</p>}
          </div>
        </Modal>
      )}

      {/* Structured Admin Financial / Notice / Policy Modal */}
      {actionDialog && (
        <Modal
          isOpen={Boolean(actionDialog)}
          onClose={() => setActionDialog(null)}
          title={
            actionDialog.type === 'SEND_NOTICE'
              ? `Send Admin Notice to ${actionDialog.targetName}`
              : actionDialog.type === 'UPDATE_COMMISSION'
                ? 'Update Platform Commission Rate'
                : 'Admin Operations Action'
          }
          maxWidth="460px"
        >
          <form onSubmit={handleDialogSubmit} style={{ display: 'grid', gap: 12 }}>
            {(actionDialog.type === 'MARK_REFUND_PAID' || actionDialog.type === 'MARK_PAYOUT_PAID') && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-op-ref">Simulated / Demo Transaction Reference *</label>
                <input id="admin-op-ref" name="providerReference" type="text" required className="zorevi-input" value={dialogForm.providerReference} onChange={(e) => setDialogForm({ ...dialogForm, providerReference: e.target.value })} />
              </div>
            )}
            {(actionDialog.type === 'CREATE_REFUND' || actionDialog.type === 'CREATE_PAYOUT') && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-op-booking-ref">Booking Reference *</label>
                <input id="admin-op-booking-ref" name="bookingReference" type="text" required className="zorevi-input" value={dialogForm.bookingReference} onChange={(e) => setDialogForm({ ...dialogForm, bookingReference: e.target.value })} />
              </div>
            )}
            {actionDialog.type === 'CREATE_REFUND' && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-op-amount">Refund Amount (INR) *</label>
                <input id="admin-op-amount" name="amount" type="number" step="0.01" min="0.01" required className="zorevi-input" value={dialogForm.amount} onChange={(e) => setDialogForm({ ...dialogForm, amount: e.target.value })} />
              </div>
            )}
            {actionDialog.type === 'CREATE_PAYOUT' && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-op-commission">Commission Amount (INR) *</label>
                <input id="admin-op-commission" name="commissionAmount" type="number" step="0.01" min="0" required className="zorevi-input" value={dialogForm.commissionAmount} onChange={(e) => setDialogForm({ ...dialogForm, commissionAmount: e.target.value })} />
              </div>
            )}
            {(actionDialog.type === 'CREATE_REFUND' || actionDialog.type === 'CANCEL_OVERRIDE') && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-op-reason">Reason / Audit Note *</label>
                <textarea id="admin-op-reason" name="reason" rows={3} required className="zorevi-input" value={dialogForm.reason} onChange={(e) => setDialogForm({ ...dialogForm, reason: e.target.value })} />
              </div>
            )}
            {actionDialog.type === 'SEND_NOTICE' && (
              <>
                <div>
                  <label className="zorevi-form-label" htmlFor="admin-notice-title">Notice Title *</label>
                  <input id="admin-notice-title" name="title" type="text" required maxLength={140} className="zorevi-input" value={dialogForm.title} onChange={(e) => setDialogForm({ ...dialogForm, title: e.target.value })} placeholder="e.g., Profile verification update" />
                </div>
                <div>
                  <label className="zorevi-form-label" htmlFor="admin-notice-message">Message *</label>
                  <textarea id="admin-notice-message" name="message" rows={3} required maxLength={1000} className="zorevi-input" value={dialogForm.message} onChange={(e) => setDialogForm({ ...dialogForm, message: e.target.value })} placeholder="Write a message that will appear in their notifications..." />
                </div>
              </>
            )}
            {actionDialog.type === 'UPDATE_COMMISSION' && (
              <div>
                <label className="zorevi-form-label" htmlFor="admin-commission-rate">Standard Zorevi Commission Rate (%) *</label>
                <input id="admin-commission-rate" name="commissionRate" type="number" step="0.5" min="0" max="50" required className="zorevi-input" value={dialogForm.commissionRate} onChange={(e) => setDialogForm({ ...dialogForm, commissionRate: e.target.value })} />
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
              <button type="button" className="zorevi-btn zorevi-btn--ghost" onClick={() => setActionDialog(null)}>Cancel</button>
              <button type="submit" className="zorevi-btn zorevi-btn--primary">Confirm Action</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default AdminOperations;
