import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, ArrowRight, BadgeCheck, Building2, CalendarDays, Check, Clock,
  FileCheck2, Image as ImageIcon, Mail, MapPin, PackageCheck, Phone, ShieldCheck, UserRound, Pencil, X,
} from 'lucide-react';
import { findDesignerApplication, saveDesignerApplication } from '../../../services/designerApplicationsStorage';
import { useAuth } from '../../../context/AuthContext';
import apiClient from '../../../services/apiClient';
import './DesignerApplicationStatus.css';

function getStatusKey(status) {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';
  if (normalizedStatus.includes('approved') || normalizedStatus.includes('studio live')) return 'approved';
  if (normalizedStatus.includes('change')) return 'changes_requested';
  if (normalizedStatus.includes('reject')) return 'rejected';
  return 'pending';
}

function formatSubmittedDate(application) {
  const date = application?.submittedAt ? new Date(application.submittedAt) : null;
  if (date && !Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  return [application?.submissionDate, application?.submissionTime].filter(Boolean).join(' ') || 'Date unavailable';
}

function getFileNames(files) {
  return Array.isArray(files) ? files.map((file) => typeof file === 'string' ? file : file?.name).filter(Boolean) : [];
}

export default function DesignerApplicationStatus() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applicationIdFromUrl = searchParams.get('applicationId') || '';
  const [applicationId, setApplicationId] = useState(applicationIdFromUrl);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [simulatedStatus, setSimulatedStatus] = useState('pending');
  const [showSubmittedApplication, setShowSubmittedApplication] = useState(false);
  const [accountLinkState, setAccountLinkState] = useState('');
  const [accountLinkError, setAccountLinkError] = useState('');
  const [linkingAccount, setLinkingAccount] = useState(false);
  const [editingApplication, setEditingApplication] = useState(false);
  const [savingApplication, setSavingApplication] = useState(false);
  const [editDraft, setEditDraft] = useState(null);
  const [editError, setEditError] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [applicationLinked, setApplicationLinked] = useState(false);

  const linkApplicationToAccount = async () => {
    setLinkingAccount(true);
    setAccountLinkError('');
    setAccountLinkState('');
    try {
      const response = await apiClient.post(`/auth/personal-stylist-applications/${encodeURIComponent(application.applicationId)}/link`, {});
      setApplicationLinked(true);
      setAccountLinkState(response.data.message || 'Your verified account is linked. The admin team can now approve your application.');
    } catch (linkError) {
      setAccountLinkError(linkError.message || 'Could not link this application.');
    } finally {
      setLinkingAccount(false);
    }
  };

  useEffect(() => {
    setApplicationId(applicationIdFromUrl);
    setApplicationLinked(false);
    setAccountLinkState('');
    setAccountLinkError('');
    setShowSubmittedApplication(false);
    if (!applicationIdFromUrl) {
      setApplication(null);
      setLoading(false);
      setError('');
      return undefined;
    }

    setLoading(true);
    setError('');
    try {
      const savedApplication = findDesignerApplication(applicationIdFromUrl);
      if (savedApplication) {
        setApplication(savedApplication);
        setSimulatedStatus(getStatusKey(savedApplication.status));
      }
      apiClient.get(`/personal-stylist-applications/${encodeURIComponent(applicationIdFromUrl)}`)
        .then((response) => {
          setApplication((current) => ({ ...(current || {}), ...response.data }));
          setSimulatedStatus(getStatusKey(response.data.status));
        })
        .catch((requestError) => setError(requestError.message || 'Could not refresh the application status from the server.'));
    } catch (requestError) {
      setApplication(null);
      setError(requestError.message || 'Could not retrieve this saved application.');
    } finally {
      setLoading(false);
    }

    return undefined;
  }, [applicationIdFromUrl]);

  useEffect(() => {
    if (applicationIdFromUrl || user?.role !== 'personal_stylist_applicant') return undefined;
    let active = true;
    setLoading(true);
    setError('');
    apiClient.get('/auth/personal-stylist-applications/mine')
      .then(({ data }) => {
        if (active && data.applicationId) {
          setSearchParams({ applicationId: data.applicationId }, { replace: true });
        } else if (active) {
          setError('No application is linked to this account yet.');
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load the application linked to this account.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [applicationIdFromUrl, setSearchParams, user?.role]);

  useEffect(() => {
    if (!application?.applicationId || !user?.emailVerified
      || user.email?.trim().toLowerCase() !== application.email?.trim().toLowerCase()) return undefined;
    let active = true;
    apiClient.get('/auth/personal-stylist-applications/mine')
      .then(({ data }) => {
        if (active && data.applicationId === application.applicationId) {
          setApplicationLinked(true);
          setAccountLinkState('Your verified account is linked. The admin team can now review your application.');
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [application?.applicationId, application?.email, user?.email, user?.emailVerified]);

  const handleLookup = (event) => {
    event.preventDefault();
    const trimmedId = applicationId.trim();
    if (trimmedId) setSearchParams({ applicationId: trimmedId });
  };

  const beginApplicationEdit = () => {
    setEditDraft({
      fullName: application?.fullName || '',
      phone: application?.phone || application?.whatsappNumber || '',
      email: application?.email || '',
      address: application?.address || '',
      city: application?.city || '',
      skills: Array.isArray(application?.skills) ? application.skills.join(', ') : '',
      experience: application?.experience || '',
      startingPrice: application?.startingPrice ?? application?.startingPricePerHour ?? '',
      portfolioLink: application?.portfolioLink || '',
    });
    setEditError('');
    setEditMessage('');
    setShowSubmittedApplication(true);
    setEditingApplication(true);
  };

  const saveApplicationEdit = async (event) => {
    event.preventDefault();
    if (!application?.applicationId || !editDraft) return;
    const skills = editDraft.skills.split(',').map((skill) => skill.trim()).filter(Boolean);
    if (!skills.length) {
      setEditError('Add at least one skill.');
      return;
    }
    setSavingApplication(true);
    setEditError('');
    setEditMessage('');
    try {
      const response = await apiClient.put(`/personal-stylist-applications/${encodeURIComponent(application.applicationId)}`, {
        fullName: editDraft.fullName.trim(),
        phone: editDraft.phone.trim(),
        email: editDraft.email.trim(),
        address: editDraft.address.trim(),
        city: editDraft.city.trim(),
        skills,
        experience: editDraft.experience.trim(),
        startingPrice: Number(editDraft.startingPrice),
        portfolioLink: editDraft.portfolioLink.trim() || null,
      });
      const updatedApplication = {
        ...application,
        ...response.data,
        location: [response.data.address, response.data.city].filter(Boolean).join(', '),
        whatsappNumber: response.data.phone,
        startingPricePerHour: response.data.startingPrice,
      };
      setApplication(updatedApplication);
      try { saveDesignerApplication(updatedApplication); } catch { /* The server copy remains saved if browser storage is full. */ }
      setEditingApplication(false);
      setShowSubmittedApplication(true);
      setEditMessage('Application updated. If you changed your email, use the new address for verification and account linking.');
    } catch (saveError) {
      setEditError(saveError.message || 'Could not update this application.');
    } finally {
      setSavingApplication(false);
    }
  };

  const fullName = application?.fullName?.trim() || 'Personal Stylist';
  const initials = fullName === 'Personal Stylist'
    ? ''
    : fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const location = application?.location || [application?.address, application?.city].filter(Boolean).join(', ');
  const submittedDate = formatSubmittedDate(application);
  const portfolioFiles = Array.isArray(application?.portfolio)
    ? application.portfolio
    : Array.isArray(application?.portfolioFiles) ? application.portfolioFiles : [];
  const certificateFiles = Array.isArray(application?.certificates) ? application.certificates : [];
  const portfolioNames = getFileNames(portfolioFiles);
  const certificateNames = getFileNames(certificateFiles);
  const skills = Array.isArray(application?.skills) ? application.skills : [];
  const startingPrice = Number(application?.startingPricePerHour ?? application?.startingPrice);
  const isApproved = simulatedStatus === 'approved';
  const changesRequested = simulatedStatus === 'changes_requested';
  const isRejected = simulatedStatus === 'rejected';
  const canEditApplication = !isApproved && !isRejected;
  const statusLabel = simulatedStatus === 'approved'
    ? 'Studio Live'
    : simulatedStatus === 'changes_requested' ? 'Changes Requested' : simulatedStatus === 'rejected' ? 'Rejected' : 'Under Review';
  const statusBadgeClass = simulatedStatus === 'approved'
    ? 'approved'
    : simulatedStatus === 'changes_requested' ? 'changes_requested' : simulatedStatus === 'rejected' ? 'rejected' : 'pending';
  const completedThrough = simulatedStatus === 'approved' ? 4 : 1;
  const progressWidth = simulatedStatus === 'approved' ? '76%' : '25%';
  const statusCopy = simulatedStatus === 'approved'
    ? {
      heading: 'Your Profile Is Live!',
      description: 'Your personal stylist application has been approved. You are ready to welcome customers.',
      note: 'Your application is approved and your studio is live.',
    }
    : isRejected
      ? {
        heading: 'Application Not Approved',
        description: 'The review team could not approve this application. Contact support if you need clarification.',
        note: 'This application is closed. You can contact the onboarding team for next steps.',
      }
      : simulatedStatus === 'changes_requested'
      ? {
        heading: 'Changes Requested',
        description: 'The onboarding team needs an update before verification can continue. Please review your submitted information and follow up on any requested changes.',
        note: 'Verification is paused until the requested changes are addressed.',
      }
      : {
        heading: 'Application is Under Verification',
        description: 'Our onboarding team is reviewing your credentials, portfolio, and identity documents to complete your personal stylist verification.',
        note: 'Estimated turnaround: within 24 hours. We’ll update your application status once the review is complete.',
      };

  const governmentIdReceived = Boolean(application?.governmentIdUploaded || application?.governmentIdFile);
  const portfolioCount = portfolioFiles.length;
  const reviewState = isApproved ? 'verified' : changesRequested ? 'requested' : 'reviewing';
  const governmentIdState = changesRequested
    ? { label: 'Action needed', detail: 'Review your identity document and any requested updates.' }
    : isApproved
      ? { label: 'Verified · Demo', detail: 'Government ID verification is complete in this demo state.' }
      : governmentIdReceived
        ? { label: 'In review', detail: 'Your submitted identity document is being checked.' }
        : { label: 'Not provided', detail: 'No government ID was attached to this application.' };
  const portfolioState = changesRequested
    ? { label: 'Changes requested', detail: 'Review portfolio feedback before verification resumes.' }
    : isApproved
      ? { label: 'Approved · Demo', detail: 'Your portfolio is approved in this demo state.' }
      : { label: 'In review', detail: `${portfolioCount} portfolio image${portfolioCount === 1 ? '' : 's'} submitted for review.` };
  const verificationTiles = [
    {
      title: 'Government ID Proof',
      Icon: ShieldCheck,
      ...governmentIdState,
      state: changesRequested ? 'requested' : isApproved ? 'verified' : governmentIdReceived ? 'reviewing' : 'pending',
    },
    {
      title: 'Studio / Business Proof',
      Icon: Building2,
      label: changesRequested ? 'Paused' : isApproved ? 'Verified · Demo' : 'Pending',
      detail: 'Studio proof is reviewed during onboarding; it is not collected in this application form.',
      state: changesRequested ? 'pending' : isApproved ? 'verified' : 'pending',
    },
    {
      title: `Portfolio Review${portfolioCount ? ` (${portfolioCount} Look${portfolioCount === 1 ? '' : 's'})` : ''}`,
      Icon: ImageIcon,
      ...portfolioState,
      state: reviewState,
    },
    {
      title: 'Standard Package Onboarding',
      Icon: PackageCheck,
      label: changesRequested ? 'Paused' : isApproved ? 'Complete · Demo' : 'Next step',
      detail: changesRequested
        ? 'Onboarding continues after requested changes are received.'
        : isApproved ? 'Standard onboarding is complete in this demo state.' : 'Profile setup follows verification.',
      state: changesRequested ? 'pending' : isApproved ? 'verified' : 'pending',
    },
  ];

  const renderStep = (stepLabel, index) => {
    const isComplete = index < completedThrough || simulatedStatus === 'approved';
    const isActive = !isComplete && index === 1;
    const isChangeStep = changesRequested && index === 1;
    const stepStatus = simulatedStatus === 'approved'
      ? 'Completed'
      : index === 0
        ? 'Completed'
        : index === 1
          ? changesRequested ? 'Changes Requested' : 'In Review'
          : index === 2
            ? changesRequested ? 'Paused' : 'Pending'
            : changesRequested ? 'Pending' : 'Final Step · Pending';

    return (
      <div className={`zorevi-step ${isComplete ? 'completed' : ''} ${isActive ? 'active' : ''} ${isChangeStep ? 'changes-requested' : ''}`} key={stepLabel}>
        <span className="zorevi-step__circle">
          {isComplete ? <Check size={18} /> : isChangeStep ? <AlertCircle size={17} /> : index + 1}
        </span>
        <span className="zorevi-step__label">{stepLabel}</span>
        <span className="zorevi-step__date">{stepStatus}</span>
      </div>
    );
  };

  const renderSubmittedDetails = () => (
    <dl className="zorevi-submitted-details">
      <div><dt>Full Name</dt><dd>{application.fullName || 'Not provided'}</dd></div>
      <div><dt>Application ID</dt><dd>{application.applicationId}</dd></div>
      <div><dt>WhatsApp Number</dt><dd>{application.whatsappNumber || application.phone || 'Not provided'}</dd></div>
      <div><dt>Email</dt><dd>{application.email || 'Not provided'}</dd></div>
      <div><dt>Location</dt><dd>{location || 'Not provided'}</dd></div>
      <div><dt>Styling Skills</dt><dd>{skills.length ? skills.join(', ') : 'Not provided'}</dd></div>
      <div><dt>Experience</dt><dd>{application.experience || 'Not provided'}</dd></div>
      <div><dt>Starting Price / Hour</dt><dd>{Number.isFinite(startingPrice) ? `₹${startingPrice.toLocaleString('en-IN')} / hour` : 'Not provided'}</dd></div>
      <div><dt>Submitted</dt><dd>{submittedDate}</dd></div>
      <div><dt>Portfolio</dt><dd>{portfolioNames.length ? portfolioNames.join(', ') : 'No images added'}{application.portfolioLink ? ` · ${application.portfolioLink}` : ''}</dd></div>
      <div><dt>Certificates</dt><dd>{certificateNames.length ? certificateNames.join(', ') : 'No certificates added'}</dd></div>
      <div><dt>Government ID</dt><dd>{governmentIdReceived ? 'Document received' : 'Not provided'}</dd></div>
    </dl>
  );

  return (
    <div className="zorevi-status-page">
      <header className="zorevi-status-header">
        <Link to="/" className="zorevi-status-logo" aria-label="Zorevi Homepage">
          <img src="/images/zorevi-logo.png" alt="Zorevi" className="zorevi-status-logo-img" />
        </Link>
        <nav className="zorevi-status-header__actions" aria-label="Support and account">
          <a className="zorevi-status-header__help" href="#designer-status-support">Help &amp; Support</a>
          <Link to="/personal-stylist/login" className="zorevi-status-login">Personal Stylist Login</Link>
        </nav>
      </header>

      <main className="zorevi-status-container">
        {loading && <section className="zorevi-status-empty" role="status">Loading your saved application…</section>}

        {!loading && application && (
          <>
            <section className="zorevi-status-card designer-status-dashboard">
              <header className="zorevi-status-card__header">
                <div className="zorevi-status-card__header-left">
                  {typeof application.profileImage === 'string' && application.profileImage
                    ? <img src={application.profileImage} alt={`${fullName} profile`} className="zorevi-status-avatar" />
                    : <div className="zorevi-status-avatar zorevi-status-avatar--initials" aria-label={`${fullName} profile`}>{initials || <UserRound size={28} />}</div>}
                  <div className="zorevi-status-meta">
                    <p className="designer-status-eyebrow">PERSONAL STYLIST APPLICATION</p>
                    <h1>{fullName}</h1>
                    <div className="zorevi-status-meta-pills">
                      <span className="zorevi-meta-pill id-pill"><FileCheck2 size={14} />{application.applicationId}</span>
                      {location && <span className="zorevi-meta-pill"><MapPin size={14} />{location}</span>}
                      <span className="zorevi-meta-pill"><CalendarDays size={14} />Submitted {submittedDate}</span>
                    </div>
                  </div>
                </div>
                <span className={`zorevi-status-badge ${statusBadgeClass}`}>
                  {isApproved ? <BadgeCheck size={17} /> : changesRequested ? <AlertCircle size={17} /> : <Clock size={17} />}
                  {statusLabel}
                </span>
              </header>

              {!isApproved && !changesRequested && !user && (
                <div className="zorevi-status-account-link">
                  <Link className="zorevi-btn zorevi-btn--primary" to={`/personal-stylist/register?applicationId=${encodeURIComponent(application.applicationId)}`}>
                    Create account and verify email
                  </Link>
                  <p>Create an account with {application.email}. After email verification, you’ll return here to link it before admin approval.</p>
                  <p>Already have an account? <Link to={`/customer/login?applicationId=${encodeURIComponent(application.applicationId)}`}>Sign in to link it</Link></p>
                </div>
              )}

              {!isApproved && !changesRequested && user && !user.emailVerified && (
                <div className="zorevi-status-account-link">
                  <Link className="zorevi-btn zorevi-btn--primary" to={`/customer/verify?email=${encodeURIComponent(user.email || application.email)}&applicationId=${encodeURIComponent(application.applicationId)}`}>
                    Verify email to continue
                  </Link>
                  <p>Verify the account email before linking this application.</p>
                </div>
              )}

              {!isApproved && !changesRequested && user?.emailVerified && user.email?.trim().toLowerCase() === application.email?.trim().toLowerCase() && (
                <div className="zorevi-status-account-link">
                  {!applicationLinked && <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={linkApplicationToAccount} disabled={linkingAccount}>
                    {linkingAccount ? 'Linking account…' : 'Link application to my account'}
                  </button>}
                  <p role={accountLinkError ? 'alert' : 'status'}>{accountLinkError || accountLinkState || 'Use the verified account with the same email address used in this application.'}</p>
                </div>
              )}

              {!isApproved && !changesRequested && user?.emailVerified && user.email?.trim().toLowerCase() !== application.email?.trim().toLowerCase() && (
                <div className="zorevi-status-account-link">
                  <p role="alert">You’re signed in as {user.email}. This application requires the verified email {application.email}.</p>
                  <button type="button" className="zorevi-btn zorevi-btn--primary" onClick={async () => {
                    await logout();
                    navigate(`/customer/login?applicationId=${encodeURIComponent(application.applicationId)}`);
                  }}>Sign out and use the application email</button>
                </div>
              )}

              <div className="zorevi-status-card__body">
                <div className="zorevi-stepper" aria-label="Application progress">
                  <span className="zorevi-stepper__progress" style={{ width: progressWidth }} aria-hidden="true" />
                  {['Submitted', 'Portfolio & ID', 'Verification', 'Studio Live'].map(renderStep)}
                </div>

                <section className={`zorevi-status-section ${statusBadgeClass}`}>
                  <div className="zorevi-status-section__header">
                    <span className="zorevi-status-section__icon-wrap">
                      {isApproved ? <BadgeCheck size={25} /> : changesRequested ? <AlertCircle size={25} /> : <ShieldCheck size={25} />}
                    </span>
                    <div>
                      <h2 className="zorevi-status-section__title">{statusCopy.heading}</h2>
                      <p className="zorevi-status-section__sub">{statusCopy.description}</p>
                    </div>
                  </div>

                  {!isApproved && !changesRequested && (
                    <p className="zorevi-status-turnaround"><Clock size={16} /> Estimated turnaround: within 24 hours</p>
                  )}

                  <div className="zorevi-checklist-grid">
                    {verificationTiles.map(({ title, Icon, label, detail, state }) => (
                      <article className="zorevi-checklist-item" key={title}>
                        <span className={`zorevi-checklist-item__icon ${state}`}>
                          {state === 'verified' ? <Check size={16} /> : <Icon size={16} />}
                        </span>
                        <span className="zorevi-checklist-item__info">
                          <strong className="zorevi-checklist-item__title">{title}</strong>
                          <span className="zorevi-checklist-item__desc">{detail}</span>
                        </span>
                        <span className={`zorevi-checklist-item__status ${state}`}>{label}</span>
                      </article>
                    ))}
                  </div>

                  {changesRequested && (
                    <div className="zorevi-status-change-note" role="status">
                      <AlertCircle size={18} />
                      <span>Verification is paused. Review the submitted details and make any updates requested by the onboarding team.</span>
                    </div>
                  )}
                  {isApproved && (
                    <div className="zorevi-status-approved-note" role="status">
                      <BadgeCheck size={18} />
                      <span>Your personal stylist application is approved and your profile is live.</span>
                    </div>
                  )}

                  <div className="zorevi-status-action-box">
                    {editMessage && <span role="status" className="zorevi-application-edit-success">{editMessage}</span>}
                    {canEditApplication && !editingApplication && (
                      <button type="button" className="zorevi-status-edit-button" onClick={beginApplicationEdit}>
                        <Pencil size={16} /> Edit application
                      </button>
                    )}
                    <button
                      type="button"
                      className="zorevi-status-view-button"
                      aria-expanded={showSubmittedApplication}
                      aria-controls="submitted-application-details"
                      onClick={() => setShowSubmittedApplication((visible) => !visible)}
                    >
                      {showSubmittedApplication ? 'Hide Submitted Application' : 'View Submitted Application'}
                      <ArrowRight size={17} />
                    </button>
                    <span>Your application details are saved for the verification team to review.</span>
                  </div>
                </section>

                {showSubmittedApplication && (
                  <section className="zorevi-submitted-panel" id="submitted-application-details">
                    <div className="zorevi-submitted-panel__heading">
                      <h2>Submitted Application</h2>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`zorevi-status-badge ${statusBadgeClass}`}>{statusLabel}</span>
                        {canEditApplication && !editingApplication && <button type="button" className="zorevi-status-edit-button" onClick={beginApplicationEdit}><Pencil size={15} /> Edit</button>}
                      </div>
                    </div>
                    {editingApplication && editDraft ? (
                      <form className="zorevi-application-edit-form" onSubmit={saveApplicationEdit}>
                        <p className="zorevi-application-edit-hint">Update your application details here. Uploaded documents are kept as submitted. If your email was incorrect, change it before verifying and linking your account.</p>
                        <div className="zorevi-application-edit-grid">
                          {[
                            ['fullName', 'Full name', 'text'], ['email', 'Email address', 'email'], ['phone', 'WhatsApp number', 'tel'],
                            ['city', 'City', 'text'], ['experience', 'Experience', 'text'], ['startingPrice', 'Starting price per hour (INR)', 'number'],
                            ['portfolioLink', 'Portfolio link', 'url'],
                          ].map(([field, label, type]) => (
                            <label key={field}>
                              {label}
                              <input required={field !== 'portfolioLink'} type={type} min={type === 'number' ? '0' : undefined} step={type === 'number' ? '0.01' : undefined}
                                value={editDraft[field]} onChange={(event) => setEditDraft((current) => ({ ...current, [field]: event.target.value }))} />
                            </label>
                          ))}
                          <label className="zorevi-application-edit-grid__wide">
                            Address
                            <textarea required rows="2" value={editDraft.address} onChange={(event) => setEditDraft((current) => ({ ...current, address: event.target.value }))} />
                          </label>
                          <label className="zorevi-application-edit-grid__wide">
                            Skills (comma separated)
                            <input required value={editDraft.skills} onChange={(event) => setEditDraft((current) => ({ ...current, skills: event.target.value }))} />
                          </label>
                        </div>
                        {editError && <p className="zorevi-application-edit-error" role="alert">{editError}</p>}
                        <div className="zorevi-application-edit-actions">
                          <button type="button" className="zorevi-status-cancel-button" disabled={savingApplication} onClick={() => setEditingApplication(false)}><X size={15} /> Cancel</button>
                          <button type="submit" className="zorevi-status-view-button" disabled={savingApplication}>{savingApplication ? 'Saving...' : 'Save changes'}</button>
                        </div>
                      </form>
                    ) : renderSubmittedDetails()}
                  </section>
                )}
              </div>
            </section>

            <section className="zorevi-support-card" id="designer-status-support">
              <div className="zorevi-support-card__left">
                <span className="zorevi-support-card__icon"><Mail size={21} /></span>
                <div>
                  <h2>Need assistance with your verification?</h2>
                  <p>Our onboarding support team can help with application questions. Demo contact details:</p>
                </div>
              </div>
              <div className="zorevi-support-card__contacts">
                <a className="zorevi-support-pill" href="mailto:support@zorevi.example"><Mail size={15} />support@zorevi.example <small>Demo</small></a>
                <a className="zorevi-support-pill" href="tel:+910000000000"><Phone size={15} />+91 00000 00000 <small>Demo</small></a>
              </div>
            </section>

          </>
        )}

        {!loading && !application && (
          <section className="zorevi-status-empty">
            <span className="zorevi-status-empty__icon">{error ? <AlertCircle size={25} /> : <FileCheck2 size={25} />}</span>
            <h1>{error ? 'Application not found' : 'Check your application status'}</h1>
            <p>{error || 'Enter your application ID to retrieve its saved status from this browser.'}</p>
            <form className="designer-status-search" onSubmit={handleLookup}>
              <label htmlFor="application-id-lookup">Application ID</label>
              <div>
                <input id="application-id-lookup" value={applicationId} onChange={(event) => setApplicationId(event.target.value)} placeholder="e.g. DSN-2026-482731" autoComplete="off" />
                <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={!applicationId.trim()}>
                  Search <ArrowRight size={16} />
                </button>
              </div>
            </form>
            <Link to="/personal-stylist/apply" className="zorevi-status-empty__back">Return to personal stylist application</Link>
          </section>
        )}
      </main>
    </div>
  );
}
