import {
  DollarSign, CreditCard, TrendingUp, Download, ArrowUpRight,
  CheckCircle2, Clock, Info, ShieldCheck, Banknote
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import Modal from '../../../components/common/Modal';
import { normalizeBookingStatusKey } from '../../../utils';

export default function DesignerEarnings() {
  const { bookings, addToast } = useApp();
  const [payoutModalOpen,setPayoutModalOpen]=useState(false);
  const [payoutBooking,setPayoutBooking]=useState('');
  const [payoutMethod,setPayoutMethod]=useState('UPI');
  const [accountHolderName,setAccountHolderName]=useState('');
  const [upiId,setUpiId]=useState('');
  const [bankAccountNumber,setBankAccountNumber]=useState('');
  const [ifscCode,setIfscCode]=useState('');
  const [bankName,setBankName]=useState('');

  const handleRequestPayout = async () => {
    if(!payoutBooking.trim()) { addToast('Select a completed, fully paid booking.', 'error'); return; }
    if(!accountHolderName.trim()) { addToast('Enter the account holder name.', 'error'); return; }
    if(payoutMethod==='UPI'&&!upiId.trim()) { addToast('Enter a UPI ID.', 'error'); return; }
    if(payoutMethod==='BANK'&&(!bankAccountNumber.trim()||!ifscCode.trim())) { addToast('Enter account number and IFSC.', 'error'); return; }
    try{
      await apiClient.post(`/bookings/${encodeURIComponent(payoutBooking)}/payout-request`,{
        payoutMethod,
        accountHolderName:accountHolderName.trim(),
        upiId:payoutMethod==='UPI'?upiId.trim():null,
        bankAccountNumber:payoutMethod==='BANK'?bankAccountNumber.trim():null,
        ifscCode:payoutMethod==='BANK'?ifscCode.trim().toUpperCase():null,
        bankName:payoutMethod==='BANK'?bankName.trim():null,
      });
      addToast('Payout request submitted to Zorevi admin.','success');
      setPayoutModalOpen(false);
    }catch(error){addToast(error.message||'Could not submit payout request.','error');}
  };

  const allBookings = bookings || [];
  const eligibleBookings = allBookings.filter((b) => !['cancelled', 'rejected'].includes(normalizeBookingStatusKey(b.status)));
  const totalAdvancesCollected = eligibleBookings.reduce((acc, b) => acc + Number(b.paidAdvanceAmount || 0), 0);
  const totalBalancesCollected = eligibleBookings.reduce((acc, b) => acc + Number(b.paidBalanceAmount || 0), 0);
  const totalRemainingDue = eligibleBookings.reduce((acc, b) => acc + Math.max(Number(b.remainingAmount || 0) - Number(b.paidBalanceAmount || 0), 0), 0);
  const verifiedTotal = totalAdvancesCollected + totalBalancesCollected;
  const completedBookings = eligibleBookings.filter((b) => normalizeBookingStatusKey(b.status) === 'completed');
  const paymentBookings = eligibleBookings.filter((b) => Number(b.paidAdvanceAmount || 0) > 0 || Number(b.paidBalanceAmount || 0) > 0);

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: '850', color: '#1E1B4B', margin: '0 0 4px 0', letterSpacing: '-0.02em' }}>
            Earnings & Advance Payments
          </h1>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Track client 30% advance receipts, remaining session balances, net earnings, and bank payouts.
          </p>
        </div>

        <button className="zorevi-btn zorevi-btn--primary" onClick={() => setPayoutModalOpen(true)}>
          <ArrowUpRight size={16} /> Request Payout
        </button>
      </div>

      {/* Distinction callout: Service fee vs shopping budget */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px',
          background: '#F5F0FF',
          border: '1.5px solid #DDD6FE',
          borderRadius: '16px',
          padding: '16px 20px',
          marginBottom: '26px',
        }}
      >
        <Info size={20} color="#7C3AED" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.85rem', color: '#4B5563', lineHeight: 1.5 }}>
          <strong style={{ color: '#7C3AED', display: 'block', marginBottom: 2 }}>
            Accounting Architecture: Designer Fees vs. Client Shopping Budgets
          </strong>
          All figures below represent your professional styling and consultation fees.
          Client wardrobe shopping budgets (e.g. ₹20,000 to ₹1,00,000) are paid directly by clients to retail stores at malls and are not treated as designer income.
        </div>
      </div>

      {/* Top 4 Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.03)' }}>
          <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>30% Advances Received</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#059669', margin: '6px 0 2px' }}>
            ₹{totalAdvancesCollected.toLocaleString('en-IN')}
          </div>
          <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: '600' }}>
            Verified via Gateway (Paid upon booking confirmation)
          </span>
        </div>

        <div style={{ background: '#FAF5FF', borderRadius: '20px', border: '1.5px solid #DDD6FE', padding: '20px' }}>
          <span style={{ fontSize: '0.72rem', color: '#7C3AED', textTransform: 'uppercase', fontWeight: '700' }}>Remaining 70% Balances Due</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#7C3AED', margin: '6px 0 2px' }}>
            ₹{totalRemainingDue.toLocaleString('en-IN')}
          </div>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>Collected at styling session completion</span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.03)' }}>
          <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>Platform Commission</span>
          <div style={{ fontSize: '1.1rem', fontWeight: '850', color: '#1E1B4B', margin: '6px 0 2px' }}>Not configured</div>
          <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>Commission rules are not available in the backend yet.</span>
        </div>

        <div style={{ background: '#FFFFFF', borderRadius: '20px', border: '1px solid #EDE9FE', padding: '20px', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.03)' }}>
          <span style={{ fontSize: '0.72rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: '700' }}>ZorWallet</span>
          <div style={{ fontSize: '1.65rem', fontWeight: '850', color: '#1E1B4B', margin: '6px 0 2px' }}>₹{verifiedTotal.toLocaleString('en-IN')}</div>
          <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: '600' }}>{completedBookings.length} completed sessions · verified payments only</span>
        </div>
      </div>

      {/* Transactions Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '24px', border: '1px solid #EDE9FE', padding: '24px', boxShadow: '0 4px 16px rgba(124, 58, 237, 0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1E1B4B', margin: 0 }}>
            Recent Advance Payments & Settlements
          </h3>
          <button className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm" onClick={() => addToast('Payment export is not connected yet.', 'info')}>
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E5E7EB', color: '#6B7280' }}>
                <th style={{ padding: '12px 14px' }}>Transaction ID</th>
                <th style={{ padding: '12px 14px' }}>Client & Occasion</th>
                <th style={{ padding: '12px 14px' }}>Date</th>
                <th style={{ padding: '12px 14px' }}>Consultation Fee</th>
                <th style={{ padding: '12px 14px' }}>Advance Paid (30%)</th>
                <th style={{ padding: '12px 14px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {paymentBookings.map((booking) => (
                <tr key={booking.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                  <td style={{ padding: '14px', fontWeight: '700', color: '#1E1B4B' }}>{booking.id}</td>
                  <td style={{ padding: '14px', color: '#4B5563' }}>{booking.customerName} • {booking.occasion || booking.service}</td>
                  <td style={{ padding: '14px', color: '#6B7280' }}>{booking.date || booking.createdAt}</td>
                  <td style={{ padding: '14px', color: '#1E1B4B', fontWeight: '700' }}>₹{Number(booking.designerFee || 0).toLocaleString('en-IN')}</td>
                  <td style={{ padding: '14px', color: '#059669', fontWeight: '700' }}>₹{Number(booking.paidAdvanceAmount || 0).toLocaleString('en-IN')}</td>
                  <td style={{ padding: '14px' }}><span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '3px 10px', borderRadius: '9999px', background: '#ECFDF5', color: '#059669' }}>Verified</span></td>
                </tr>
              ))}
              {paymentBookings.length === 0 && <tr><td colSpan="6" style={{ padding: '18px', color: '#6B7280' }}>No verified booking payments have been recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={payoutModalOpen} onClose={() => setPayoutModalOpen(false)} title="Request ZorWallet Payout">
        <div style={{ display:'flex', flexDirection:'column', gap:'14px', minWidth:'320px' }}>
          <div>
            <label style={{display:'block',fontSize:'0.82rem',fontWeight:'700',marginBottom:'6px'}}>Completed booking</label>
            <select className="zorevi-select" value={payoutBooking} onChange={(e)=>setPayoutBooking(e.target.value)}>
              <option value="">Select a completed, fully paid booking</option>
              {completedBookings.filter((b)=>b.paymentStatus==='PAID').map((b)=><option key={b.id} value={b.id}>{b.id} — ₹{Number(b.designerFee||0).toLocaleString('en-IN')}</option>)}
            </select>
          </div>
          <div>
            <label style={{display:'block',fontSize:'0.82rem',fontWeight:'700',marginBottom:'6px'}}>Payout method</label>
            <select className="zorevi-select" value={payoutMethod} onChange={(e)=>setPayoutMethod(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank account</option>
            </select>
          </div>
          <label style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'0.82rem',fontWeight:'700'}}>
            Account holder name
            <input className="zorevi-input" value={accountHolderName} onChange={(e)=>setAccountHolderName(e.target.value)} />
          </label>
          {payoutMethod==='UPI' ? (
            <label style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'0.82rem',fontWeight:'700'}}>
              UPI ID
              <input className="zorevi-input" placeholder="name@bank" value={upiId} onChange={(e)=>setUpiId(e.target.value)} />
            </label>
          ) : (
            <>
              <label style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'0.82rem',fontWeight:'700'}}>
                Bank account number
                <input className="zorevi-input" value={bankAccountNumber} onChange={(e)=>setBankAccountNumber(e.target.value)} />
              </label>
              <label style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'0.82rem',fontWeight:'700'}}>
                IFSC code
                <input className="zorevi-input" value={ifscCode} onChange={(e)=>setIfscCode(e.target.value)} />
              </label>
              <label style={{display:'flex',flexDirection:'column',gap:'6px',fontSize:'0.82rem',fontWeight:'700'}}>
                Bank name
                <input className="zorevi-input" value={bankName} onChange={(e)=>setBankName(e.target.value)} />
              </label>
            </>
          )}
          <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={handleRequestPayout}>Submit Payout Request</button>
        </div>
      </Modal>
    </div>
  );
}
