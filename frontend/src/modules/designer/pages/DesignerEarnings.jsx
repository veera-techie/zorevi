import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight, Download, Info, ShieldCheck, CheckCircle2, Clock, AlertTriangle, Wallet
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import Modal from '../../../components/common/Modal';
import { useApp } from '../../../context/AppContext';
import { formatCurrency } from '../../../utils';

export default function DesignerEarnings() {
  const { addToast } = useApp();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [selectedBookingRef, setSelectedBookingRef] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('UPI');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/personal-stylist/earnings/summary');
      setSummary(data);
      if (data?.eligibleBookingsForPayout?.length > 0) {
        setSelectedBookingRef((prev) => prev || data.eligibleBookingsForPayout[0].bookingReference);
      }
    } catch (err) {
      setError(err.message || 'Could not load earnings summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    if (!selectedBookingRef || !accountHolderName.trim()) {
      addToast('Select a completed booking and enter the account holder name.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(`/personal-stylist/earnings/payouts/${encodeURIComponent(selectedBookingRef)}`, {
        payoutMethod,
        accountHolderName: accountHolderName.trim(),
        upiId: payoutMethod === 'UPI' ? upiId.trim() : null,
        bankAccountNumber: payoutMethod === 'BANK' ? bankAccountNumber.trim() : null,
        ifscCode: payoutMethod === 'BANK' ? ifscCode.trim().toUpperCase() : null,
        bankName: payoutMethod === 'BANK' ? bankName.trim() : null,
      });
      addToast('Simulated payout request submitted for Admin approval.', 'success');
      setPayoutModalOpen(false);
      await loadSummary();
    } catch (err) {
      addToast(err.message || 'Could not submit payout request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Payout ID', 'Booking Reference', 'Gross (INR)', 'Commission (INR)', 'Net (INR)', 'Method', 'Status', 'Reference', 'Created At'],
      ...((summary?.payoutHistory || []).map((p) => [
        p.id, p.bookingReference, p.grossAmount, p.commissionAmount, p.netAmount, p.payoutMethod || '', p.status, p.providerReference || '', p.createdAt,
      ])),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'zorevi-stylist-simulated-payouts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const eligible = summary?.eligibleBookingsForPayout || [];
  const payouts = summary?.payoutHistory || [];
  const adjustments = summary?.adjustments || [];
  const commissionPct = summary?.commissionRatePercent ?? 5;

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: '850', color: '#1E1B4B', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            Personal Stylist Earnings &amp; Simulated Payouts
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Track completed sessions, {commissionPct}% Zorevi platform commission, available vs. held earnings, and simulated payouts.
          </p>
        </div>

        <button
          type="button"
          className="zorevi-btn zorevi-btn--primary"
          disabled={eligible.length === 0}
          onClick={() => setPayoutModalOpen(true)}
        >
          <ArrowUpRight size={16} /> Request Simulated Payout ({eligible.length} ready)
        </button>
      </div>

      {/* Explicit Demo Notice + Service Fee vs Budget Separation */}
      <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
        <div style={{ background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 14, padding: '10px 16px', color: '#92400E', fontSize: '0.8rem', fontWeight: 800 }}>
          {summary?.notice || 'SIMULATED PAYOUTS ONLY – NO REAL MONEY IS TRANSFERRED'} • Earnings unlock after session completion, 70% balance collection, and dispute clearance.
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', background: '#F5F0FF', border: '1.5px solid #DDD6FE', borderRadius: '16px', padding: '14px 18px' }}>
          <Info size={20} color="#7C3AED" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: '0.84rem', color: '#4B5563', lineHeight: 1.5 }}>
            <strong style={{ color: '#7C3AED', display: 'block', marginBottom: 2 }}>
              Stylist Service Fees vs. Client Shopping Budgets
            </strong>
            Only your verified styling service fees appear here. Customer shopping budgets paid to retail stores are separate and excluded from commission or earnings calculations.
          </div>
        </div>
      </div>

      {error && <p role="alert" style={{ color: '#DC2626', marginBottom: 16 }}>{error}</p>}
      {loading && <p role="status" style={{ color: '#6B7280', marginBottom: 16 }}>Loading stylist earnings ledger…</p>}

      {/* Primary Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '26px' }}>
        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>Completed &amp; Settled Bookings</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#1E1B4B', margin: '6px 0 2px' }}>{summary?.totalCompletedBookings ?? 0}</div>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>Gross Eligible: {formatCurrency(summary?.grossServiceEarnings ?? 0)}</span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>Zorevi Commission ({commissionPct}%)</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#7C3AED', margin: '6px 0 2px' }}>{formatCurrency(summary?.zoreviCommissionAmount ?? 0)}</div>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>Net Stylist Earnings: {formatCurrency(summary?.netStylistEarnings ?? 0)}</span>
        </div>

        <div style={{ background: '#ECFDF5', borderRadius: '20px', border: '1.5px solid #6EE7B7', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#065F46', textTransform: 'uppercase', fontWeight: '700' }}>Available for Payout</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#047857', margin: '6px 0 2px' }}>{formatCurrency(summary?.availableEarnings ?? 0)}</div>
          <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 600 }}>{eligible.length} eligible session(s)</span>
        </div>

        <div style={{ background: '#FAF5FF', borderRadius: '20px', border: '1.5px solid #DDD6FE', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#6D28D9', textTransform: 'uppercase', fontWeight: '700' }}>Pending / In-Flight</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#6D28D9', margin: '6px 0 2px' }}>{formatCurrency(summary?.pendingEarnings ?? 0)}</div>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>Awaiting 70% balance or Admin approval</span>
        </div>

        <div style={{ background: '#FFF7ED', borderRadius: '20px', border: '1px solid #FDBA74', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#9A3412', textTransform: 'uppercase', fontWeight: '700' }}>Held / Disputed Earnings</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#C2410C', margin: '6px 0 2px' }}>{formatCurrency(summary?.heldEarnings ?? 0)}</div>
          <span style={{ fontSize: '0.75rem', color: '#9A3412' }}>Held for refunds or no-show review</span>
        </div>
      </div>

      {/* Payout History Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE', padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1E1B4B', margin: 0 }}>
            Simulated Payout History
          </h3>
          <button type="button" className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E5E7EB', color: '#6B7280' }}>
                <th style={{ padding: '12px 14px' }}>Booking</th>
                <th style={{ padding: '12px 14px' }}>Gross Fee</th>
                <th style={{ padding: '12px 14px' }}>Commission ({commissionPct}%)</th>
                <th style={{ padding: '12px 14px' }}>Net Payout</th>
                <th style={{ padding: '12px 14px' }}>Method</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
                <th style={{ padding: '12px 14px' }}>Simulated Reference</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '14px', fontWeight: '700', color: '#1E1B4B' }}>{p.bookingReference}</td>
                  <td style={{ padding: '14px' }}>{formatCurrency(p.grossAmount)}</td>
                  <td style={{ padding: '14px', color: '#6B7280' }}>− {formatCurrency(p.commissionAmount)}</td>
                  <td style={{ padding: '14px', color: '#059669', fontWeight: '700' }}>{formatCurrency(p.netAmount)}</td>
                  <td style={{ padding: '14px' }}>{p.payoutMethod || 'BANK'}</td>
                  <td style={{ padding: '14px' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: p.status === 'PAID' ? '#ECFDF5' : '#FEF3C7', color: p.status === 'PAID' ? '#047857' : '#B45309' }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px', color: '#6B7280' }}>{p.providerReference || 'Awaiting simulation'}</td>
                </tr>
              ))}
              {payouts.length === 0 && (
                <tr><td colSpan="7" style={{ padding: '18px', color: '#6B7280' }}>No simulated payouts requested yet. Complete sessions and collect 70% balances to unlock earnings.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Refunds & Adjustments Ledger */}
      <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE', padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 14px' }}>
          Refund &amp; Adjustment History
        </h3>
        {adjustments.length === 0 ? (
          <p style={{ color: '#6B7280', fontSize: '0.86rem', margin: 0 }}>No refunds or earnings adjustments recorded.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {adjustments.map((adj) => (
              <div key={adj.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '12px 14px', borderRadius: 12, background: '#FAF7FF', border: '1px solid #E9DDF8' }}>
                <div>
                  <strong style={{ color: '#1E1B4B' }}>#{adj.bookingReference}</strong> • {adj.policyReason || 'REFUND'}
                  <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>{adj.reason}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ color: '#DC2626' }}>Refund: {formatCurrency(adj.amount)}</strong>
                  <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>Status: {adj.status}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simulated Payout Request Modal */}
      <Modal
        isOpen={payoutModalOpen}
        onClose={() => setPayoutModalOpen(false)}
        title="Request Simulated Stylist Payout"
        maxWidth="500px"
      >
        <form onSubmit={handleRequestPayout} style={{ display: 'grid', gap: 14 }}>
          <div style={{ padding: '10px 12px', borderRadius: 10, background: '#FEF3C7', color: '#92400E', fontSize: '0.78rem', fontWeight: 700 }}>
            SIMULATED PAYOUT – NO REAL MONEY IS TRANSFERRED
          </div>

          <div>
            <label className="zorevi-form-label" htmlFor="payout-booking-ref">Completed &amp; Paid Booking *</label>
            <select id="payout-booking-ref" className="zorevi-input" value={selectedBookingRef} onChange={(e) => setSelectedBookingRef(e.target.value)}>
              {eligible.map((b) => (
                <option key={b.bookingReference} value={b.bookingReference}>
                  {b.bookingReference} • {b.customerName} • Net {formatCurrency(b.netAmount)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="zorevi-form-label" htmlFor="payout-method">Simulated Payout Method *</label>
            <select id="payout-method" className="zorevi-input" value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)}>
              <option value="UPI">Demo UPI Transfer</option>
              <option value="BANK">Demo Bank Account Transfer</option>
            </select>
          </div>

          <div>
            <label className="zorevi-form-label" htmlFor="payout-holder">Account Holder Name *</label>
            <input id="payout-holder" type="text" required className="zorevi-input" value={accountHolderName} onChange={(e) => setAccountHolderName(e.target.value)} />
          </div>

          {payoutMethod === 'UPI' ? (
            <div>
              <label className="zorevi-form-label" htmlFor="payout-upi">UPI ID *</label>
              <input id="payout-upi" type="text" required className="zorevi-input" placeholder="stylist@okaxis" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
            </div>
          ) : (
            <>
              <div>
                <label className="zorevi-form-label" htmlFor="payout-bank-num">Bank Account Number *</label>
                <input id="payout-bank-num" type="text" required className="zorevi-input" value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="zorevi-form-label" htmlFor="payout-ifsc">IFSC Code *</label>
                  <input id="payout-ifsc" type="text" required className="zorevi-input" value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} />
                </div>
                <div>
                  <label className="zorevi-form-label" htmlFor="payout-bank-name">Bank Name</label>
                  <input id="payout-bank-name" type="text" className="zorevi-input" value={bankName} onChange={(e) => setBankName(e.target.value)} />
                </div>
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zorevi-btn zorevi-btn--ghost" onClick={() => setPayoutModalOpen(false)}>Cancel</button>
            <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Simulated Payout Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
