import { useCallback, useEffect, useState } from 'react';
import {
  Check, X, FileText, CheckCircle2,
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import './AdminStyles.css';

export default function AdminVerification() {
  const [activeFilter, setActiveFilter] = useState('open');
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // overview, documents, portfolio, activity
  const { addToast } = useApp();

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await apiClient.get('/admin/personal-stylist-applications');
      const items = response.data.map(({ application, linkedToAccount, documents = [] }) => ({
        id: application.applicationId,
        name: application.fullName,
        email: application.email,
        phone: application.phone,
        location: [application.city, application.address].filter(Boolean).join(', '),
        title: (application.skills || []).join(', ') || 'Personal Stylist',
        specializations: application.skills || [],
        status: ({ PENDING_REVIEW: 'Pending', IN_REVIEW: 'In Review', CHANGES_REQUESTED: 'Resubmitted', APPROVED: 'Approved', REJECTED: 'Rejected' })[application.status] || application.status,
        submittedDate: application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : '—',
        experience: application.experience || 'Not provided',
        startingPrice: application.startingPrice,
        portfolioLink: application.portfolioLink,
        portfolioFiles: application.portfolioFiles || [],
        certificateFiles: application.certificates || [],
        hasGovernmentId: application.governmentIdUploaded,
        uploadedDocuments: documents,
        linkedToAccount,
        avatar: '',
        bio: application.experience ? `${application.experience} experience` : 'No background details provided.',
      }));
      const approvedByEmail = new Map();
      items.forEach((item) => {
        if (item.status === 'Approved') approvedByEmail.set(item.email?.trim().toLowerCase(), item);
      });
      items.forEach((item) => {
        const approvedApplication = approvedByEmail.get(item.email?.trim().toLowerCase());
        if (approvedApplication && item.status !== 'Approved') {
          item.duplicateOfApprovedApplicationId = approvedApplication.id;
        }
      });
      setApplications(items);
      setSelectedId((current) => items.some((item) => item.id === current) ? current : items[0]?.id || null);
    } catch (error) {
      setLoadError(error.message || 'Could not load personal stylist applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadApplications(); }, [loadApplications]);

  const filteredApps = applications.filter((app) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'open') return ['Pending', 'In Review', 'Resubmitted'].includes(app.status);
    if (activeFilter === 'pending') return app.status === 'Pending';
    if (activeFilter === 'resubmitted') return app.status === 'Resubmitted';
    if (activeFilter === 'in_review') return app.status === 'In Review';
    return true;
  });

  const selectedApp = filteredApps.find((app) => app.id === selectedId) || filteredApps[0] || null;

  const submitDecision = async (decision) => {
    if (!selectedApp) return;
    setActionBusy(true);
    try {
      await apiClient.post(`/admin/personal-stylist-applications/${encodeURIComponent(selectedApp.id)}/review`, { decision });
      addToast(decision === 'APPROVE' ? `Approved ${selectedApp.name}. Personal Stylist sign-in is enabled.` : decision === 'REJECT' ? `Application rejected for ${selectedApp.name}.` : `Changes requested from ${selectedApp.name}.`, 'success');
      await loadApplications();
    } catch (error) {
      addToast(error.message || 'Could not update this application.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="zorevi-admin-dash">
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Personal Stylist Verification Queue</h1>
          <p className="zorevi-admin-dash__sub">
            Review stylist applications, verify government documents & portfolios, and grant marketplace access.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {[
          { id: 'all', label: `All (${applications.length})` },
          { id: 'open', label: `Needs Review (${applications.filter((a) => ['Pending', 'In Review', 'Resubmitted'].includes(a.status)).length})` },
          { id: 'pending', label: `Pending (${applications.filter((a) => a.status === 'Pending').length})` },
          { id: 'resubmitted', label: `Resubmitted (${applications.filter((a) => a.status === 'Resubmitted').length})` },
          { id: 'in_review', label: `In Review (${applications.filter((a) => a.status === 'In Review').length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`zorevi-btn zorevi-btn--sm ${activeFilter === tab.id ? 'zorevi-btn--primary' : 'zorevi-btn--outline'}`}
            onClick={() => setActiveFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Two Column Layout matching screenshot */}
      <div className="zorevi-admin-verif-grid">
        {/* Left Column: Applicants Table */}
        <div className="zorevi-admin-card" style={{ padding: '16px' }}>
          <div className="zorevi-admin-table-wrap">
            <table className="zorevi-admin-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Specialization</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan="3">Loading applications…</td></tr>}
                {!loading && loadError && <tr><td colSpan="3" role="alert">{loadError}</td></tr>}
                {!loading && !loadError && filteredApps.length === 0 && <tr><td colSpan="3">No applications in this queue.</td></tr>}
                {filteredApps.map((app) => {
                  const isSelected = selectedApp?.id === app.id;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedId(app.id)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? '#FAF5FF' : 'transparent',
                        borderLeft: isSelected ? '3px solid #7C3AED' : 'none',
                      }}
                    >
                      <td style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div aria-hidden="true" style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#EDE9FE', color: '#6D28D9', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{app.name?.charAt(0) || '?'}</div>
                        <div>
                          <strong>{app.name}</strong>
                          <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>{app.location}</div>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#4B5563' }}>{app.specializations[0]}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: '700',
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            background: app.status === 'Approved' || app.duplicateOfApprovedApplicationId ? '#ECFDF5' : app.status === 'Rejected' ? '#FEF2F2' : '#FFFBEB',
                            color: app.status === 'Approved' || app.duplicateOfApprovedApplicationId ? '#059669' : app.status === 'Rejected' ? '#EF4444' : '#B45309',
                          }}
                        >
                          {app.duplicateOfApprovedApplicationId ? 'Already approved' : app.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>

        {/* Right Column: Applicant Details Card matching screenshot */}
        <div className="zorevi-admin-card">
          {!selectedApp ? <p>{loadError || (loading ? 'Loading application…' : 'Select an application to review.')}</p> : <>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', paddingBottom: '20px', borderBottom: '1px solid #F3F4F6', marginBottom: '20px' }}>
            <div aria-hidden="true" style={{ width: '72px', height: '72px', borderRadius: '50%', background: '#EDE9FE', color: '#6D28D9', display: 'grid', placeItems: 'center', fontSize: '1.8rem', fontWeight: 700 }}>{selectedApp.name?.charAt(0) || '?'}</div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#1E1B4B', margin: 0 }}>{selectedApp.name}</h2>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '9999px', background: '#FFFBEB', color: '#B45309' }}>
                  {selectedApp.duplicateOfApprovedApplicationId ? 'Already approved' : selectedApp.status}
                </span>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#7C3AED', fontWeight: '600', margin: '2px 0 6px' }}>
                {selectedApp.title} • {selectedApp.location}
              </p>
              <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#6B7280' }}>
                <span>Applied: {selectedApp.submittedDate}</span>
                <span>Phone: {selectedApp.phone}</span>
              </div>
            </div>
          </div>

          {/* Sub Navigation */}
          <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E5E7EB', marginBottom: '20px' }}>
            {['overview', 'documents', 'portfolio', 'activity'].map((tab) => (
              <button
                key={tab}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  background: 'none',
                  borderBottom: activeTab === tab ? '2px solid #7C3AED' : 'none',
                  color: activeTab === tab ? '#7C3AED' : '#6B7280',
                  fontWeight: activeTab === tab ? '700' : '500',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Overview Content */}
          {activeTab === 'overview' && (
            <div>
              {/* Documents Checklist matching screenshot */}
              <div style={{ background: '#FAF5FF', border: '1px solid #DDD6FE', borderRadius: '16px', padding: '16px', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '12px' }}>
                  Application documents received
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: selectedApp.hasGovernmentId ? '#059669' : '#6B7280' }}>
                    {selectedApp.hasGovernmentId ? <CheckCircle2 size={15} /> : <FileText size={15} />} Government ID {selectedApp.hasGovernmentId ? 'received' : 'not attached'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: selectedApp.certificateFiles.length ? '#059669' : '#6B7280' }}>
                    {selectedApp.certificateFiles.length ? <CheckCircle2 size={15} /> : <FileText size={15} />} Certificates: {selectedApp.certificateFiles.length}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4B5563' }}>
                    <FileText size={15} /> Application email: {selectedApp.email}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: selectedApp.linkedToAccount ? '#059669' : '#B45309' }}>
                    {selectedApp.linkedToAccount ? <CheckCircle2 size={15} /> : <FileText size={15} />} Account {selectedApp.linkedToAccount ? 'linked' : 'not linked'}
                  </div>
                </div>
              </div>

              {/* Portfolio Preview */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '10px' }}>
                  Portfolio submissions ({selectedApp.portfolioFiles.length})
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {selectedApp.portfolioFiles.length ? selectedApp.portfolioFiles.map((file) => (
                    <div key={file} style={{ minHeight: '48px', borderRadius: '10px', padding: '8px', background: '#F3F4F6', display: 'flex', alignItems: 'center', gap: '6px', overflowWrap: 'anywhere', fontSize: '0.75rem' }}><FileText size={15} />{file}</div>
                  )) : <span>No portfolio files attached.</span>}
                </div>
              </div>

              {/* Bio & Details */}
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1E1B4B', marginBottom: '6px' }}>
                  About & Background
                </h4>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', lineHeight: '1.5', margin: 0 }}>
                  {selectedApp.bio}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '16px', textAlign: 'center' }}>
                  <div style={{ background: '#F9FAFB', padding: '10px', borderRadius: '10px' }}>
                    <strong style={{ fontSize: '1rem', color: '#1E1B4B', display: 'block' }}>{selectedApp.experience}</strong>
                    <small style={{ color: '#6B7280', fontSize: '0.72rem' }}>Experience</small>
                  </div>
                  <div style={{ background: '#F9FAFB', padding: '10px', borderRadius: '10px' }}>
                    <strong style={{ fontSize: '1rem', color: '#1E1B4B', display: 'block' }}>{selectedApp.teamSize || 4} members</strong>
                    <small style={{ color: '#6B7280', fontSize: '0.72rem' }}>Studio Team</small>
                  </div>
                  <div style={{ background: '#F9FAFB', padding: '10px', borderRadius: '10px' }}>
                    <strong style={{ fontSize: '1rem', color: '#1E1B4B', display: 'block' }}>Own Studio</strong>
                    <small style={{ color: '#6B7280', fontSize: '0.72rem' }}>Profile Type</small>
                  </div>
                </div>
              </div>

              {/* Action Buttons matching screenshot */}
              <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid #F3F4F6' }}>
                {selectedApp.duplicateOfApprovedApplicationId
                  ? <span role="status" style={{ alignSelf: 'center', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#047857' }}>
                    <CheckCircle2 size={16} /> This email already has an approved application. Personal Stylist account access is enabled. Approved application: {selectedApp.duplicateOfApprovedApplicationId}.
                  </span>
                  : ['Approved', 'Rejected'].includes(selectedApp.status)
                  ? <span role="status" style={{ alignSelf: 'center', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: selectedApp.status === 'Approved' ? '#047857' : '#B42318' }}>
                    {selectedApp.status === 'Approved' && <CheckCircle2 size={16} />}
                    {selectedApp.status === 'Approved' ? 'Approved & verified. Personal Stylist access is enabled.' : 'Application rejected. No further review action is available.'}
                  </span>
                  : <>
                    {!selectedApp.linkedToAccount && <span role="status" style={{ alignSelf: 'center', fontSize: '0.8rem', color: '#92400E' }}>Applicant must verify email and link their account before approval.</span>}
                    <button
                      className="zorevi-btn zorevi-btn--primary"
                      style={{ background: '#10B981', flex: 1.2 }}
                      onClick={() => submitDecision('APPROVE')}
                      disabled={actionBusy || !selectedApp.linkedToAccount}
                    >
                      <Check size={16} /> Approve & Verify
                    </button>
                    <button
                      className="zorevi-btn zorevi-btn--outline"
                      style={{ color: '#EF4444', borderColor: '#FECACA' }}
                      onClick={() => submitDecision('REJECT')}
                      disabled={actionBusy}
                    >
                      <X size={16} /> Reject
                    </button>
                    <button
                      className="zorevi-btn zorevi-btn--outline"
                      onClick={() => submitDecision('REQUEST_CHANGES')}
                      disabled={actionBusy}
                    >
                      Request Info
                    </button>
                  </>}
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div style={{ padding: '10px 0' }}>
              <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '16px' }}>
                Click below to preview or re-verify uploaded identity documents:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {selectedApp.uploadedDocuments.map((doc, i) => (
                  <div key={`${doc.storageName}-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px', background: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <FileText size={18} color="#7C3AED" />
                      <strong>{doc.category === 'government-id' ? 'Government ID' : doc.category === 'certificate' ? `Certificate ${i}` : `Portfolio file ${i}`}</strong>
                    </div>
                    <a href={`/api/admin/personal-stylist-applications/${encodeURIComponent(selectedApp.id)}/documents/${encodeURIComponent(doc.storageName)}`} target="_blank" rel="noreferrer" className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">Preview / download</a>
                  </div>
                ))}
                {selectedApp.uploadedDocuments.length === 0 && <p>No supporting files were attached.</p>}
              </div>
            </div>
          )}
          </>}
        </div>
      </div>
    </div>
  );
}

