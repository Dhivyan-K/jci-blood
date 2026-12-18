import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Ban, CalendarClock, CheckCircle2, Clock3, Droplet,
  FileSpreadsheet, FileText, HeartPulse, Mail, MapPin, Pencil, Phone, ShieldAlert, Trash2, UserRound,
} from 'lucide-react';
import { adminApi } from '../lib/api.js';
import { Avatar, Badge, Button, ConfirmDialog, Field, Modal, Panel, ReadonlyRow, inputClassName } from './ui.jsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const URGENCY_LEVELS = ['Normal', 'Urgent', 'Emergency'];

function todayLocalInput() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function formatUserStatus(user) {
  if (!user) return 'Inactive';
  return user.accountStatus === 'active' ? 'Active' : 'Inactive';
}

export function formatDonorAvailability(status) {
  return status === 'Available' ? 'Available' : 'Unavailable';
}

export function formatDonorProfileStatus(status) {
  return status === 'Inactive' ? 'Inactive' : 'Active';
}

export function UserDetailModal({ userId, open, onClose, onEdit, onToggleStatus, onDelete }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !userId) { setDetail(null); return; }
    let active = true;
    setError('');
    adminApi.user(userId)
      .then((res) => { if (active) setDetail(res); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [open, userId]);

  const user = detail?.user;
  const donor = detail?.donorProfile;
  const requests = detail?.requests || [];
  const safety = detail?.safety;
  const auditHistory = detail?.auditHistory || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? user.fullName : 'User profile'}
      subtitle={user ? `@${user.username} · registered ${new Date(user.createdAt).toLocaleString()}` : 'Loading user details…'}
      size="max-w-3xl"
    >
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
      {!detail && !error && <p className="py-10 text-center text-sm text-muted">Loading user details…</p>}
      {user && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-stone-50 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={user.fullName} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-ink">{user.fullName}</h3>
                  <Badge>{formatUserStatus(user)}</Badge>
                  {user.isDeleted && <Badge>Archived</Badge>}
                </div>
                <p className="text-xs text-muted">@{user.username}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => onEdit(user)}><Pencil className="h-3.5 w-3.5" />Edit</Button>
              <Button size="sm" variant={user.accountStatus === 'active' ? 'secondary' : 'success'} onClick={() => onToggleStatus(user)}>
                {user.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
              </Button>
              {!user.isDeleted && (
                <Button size="sm" variant="danger" onClick={() => onDelete(user, safety)}>
                  <Trash2 className="h-3.5 w-3.5" />Delete
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Account & contact details" contentClassName="px-4 py-2">
              <ReadonlyRow label="Account status"><Badge>{formatUserStatus(user)}</Badge></ReadonlyRow>
              <ReadonlyRow label="Mobile">{user.mobileNumber || '—'}</ReadonlyRow>
              <ReadonlyRow label="Email">{user.email || '—'}</ReadonlyRow>
              <ReadonlyRow label="District / Area">{[user.district, user.cityArea].filter(Boolean).join(', ') || '—'}</ReadonlyRow>
              <ReadonlyRow label="Address">{user.address || '—'}</ReadonlyRow>
              <ReadonlyRow label="Registered">{new Date(user.createdAt).toLocaleString()}</ReadonlyRow>
              {user.deletedAt && <ReadonlyRow label="Soft-deleted">{new Date(user.deletedAt).toLocaleString()}</ReadonlyRow>}
              {user.deletionReason && <ReadonlyRow label="Deletion reason">{user.deletionReason}</ReadonlyRow>}
            </Panel>

            <Panel title="Linked donor profile" contentClassName="px-4 py-3">
              {donor ? (
                <div className="space-y-1">
                  <ReadonlyRow label="Donor status"><Badge>{formatDonorProfileStatus(donor.profileStatus)}</Badge></ReadonlyRow>
                  <ReadonlyRow label="Blood group">{donor.bloodGroup}</ReadonlyRow>
                  <ReadonlyRow label="Availability"><Badge>{formatDonorAvailability(donor.availabilityStatus)}</Badge></ReadonlyRow>
                  <ReadonlyRow label="Mobile">{donor.mobileNumber}</ReadonlyRow>
                  <ReadonlyRow label="Location">{donor.district}, {donor.cityArea}</ReadonlyRow>
                  <ReadonlyRow label="Confirmed donations">{safety?.confirmedDonationCount ?? 0}</ReadonlyRow>
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-muted">This user has not registered a donor profile.</p>
              )}
            </Panel>
          </div>

          <Panel title={`Associated blood requests (${requests.length})`} contentClassName="divide-y divide-stone-100">
            {requests.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted">No blood requests submitted by this account.</p>
            ) : (
              requests.map((req) => (
                <Link key={req._id} to={`/requests/${req._id}`} onClick={onClose} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50">
                  <div>
                    <span className="font-mono text-xs font-bold text-wine-700">{req.requestCode || req._id.slice(-8)}</span>
                    <p className="text-xs font-semibold text-ink">{req.patientName} · {req.bloodGroup} · {req.status}</p>
                    <p className="text-[11px] text-muted">{req.hospitalName} · {new Date(req.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{req.status}</Badge>
                    {req.isArchived && <Badge>Archived</Badge>}
                    <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
                  </div>
                </Link>
              ))
            )}
          </Panel>

          <Panel title="Account audit trail" contentClassName="divide-y divide-stone-100">
            {auditHistory.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">No audit events recorded yet.</p>
            ) : (
              auditHistory.map((item) => (
                <div key={item._id} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-ink">{item.action}</strong>
                    <span className="text-[10px] text-muted">{new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    by {item.actor?.fullName || 'Admin'}
                    {item.details?.reason ? ` · Reason: ${item.details.reason}` : ''}
                  </p>
                </div>
              ))
            )}
          </Panel>
        </div>
      )}
    </Modal>
  );
}

export function UserEditModal({ user, open, onClose, onSaved }) {
  const [form, setForm] = useState({
    fullName: '', username: '', mobileNumber: '', email: '', address: '', district: '', cityArea: '', accountStatus: 'active',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setError('');
    setForm({
      fullName: user.fullName || '',
      username: user.username || '',
      mobileNumber: user.mobileNumber || '',
      email: user.email || '',
      address: user.address || '',
      district: user.district || '',
      cityArea: user.cityArea || '',
      accountStatus: user.accountStatus || 'active',
    });
  }, [open, user]);

  const setField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.fullName.trim().length < 2) return setError('Full name must be at least 2 characters.');
    if (!/^[a-z0-9._-]{3,40}$/i.test(form.username.trim())) return setError('Username must be 3–40 characters (letters, numbers, dots, underscores, hyphens).');
    if (form.mobileNumber.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.mobileNumber.trim())) return setError('Mobile number must be 7–15 digits.');
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    setBusy(true);
    try {
      await adminApi.updateUser(user._id, form);
      await onSaved('User profile updated.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit user account" subtitle={user ? `@${user.username}` : ''} size="max-w-2xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-muted">
          Updating user account fields preserves any linked donor profile, blood requests, and donation history.
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input value={form.fullName} onChange={setField('fullName')} required minLength={2} maxLength={100} className={inputClassName()} /></Field>
          <Field label="Username"><input value={form.username} onChange={setField('username')} required minLength={3} maxLength={40} className={inputClassName()} /></Field>
          <Field label="Mobile number"><input value={form.mobileNumber} onChange={setField('mobileNumber')} placeholder="Optional 7–15 digits" maxLength={15} className={inputClassName()} /></Field>
          <Field label="Email"><input type="email" value={form.email} onChange={setField('email')} placeholder="Optional email" maxLength={120} className={inputClassName()} /></Field>
          <Field label="District"><input value={form.district} onChange={setField('district')} maxLength={100} className={inputClassName()} /></Field>
          <Field label="City / Area"><input value={form.cityArea} onChange={setField('cityArea')} maxLength={100} className={inputClassName()} /></Field>
        </div>
        <Field label="Address"><textarea rows={2} value={form.address} onChange={setField('address')} maxLength={300} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></Field>
        <Field label="Account status">
          <select value={form.accountStatus} onChange={setField('accountStatus')} className={inputClassName()}>
            <option value="active">Active</option>
            <option value="disabled">Inactive</option>
          </select>
        </Field>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function DonorDetailModal({ donorId, open, onClose, onEdit, onToggleAvailability, onToggleStatus, onDelete, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelAssignmentTarget, setCancelAssignmentTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState('');
  const [exportFeedback, setExportFeedback] = useState('');

  const load = async () => {
    if (!open || !donorId) return;
    setError('');
    try {
      setDetail(await adminApi.donor(donorId));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    setDetail(null);
    setNotice('');
    setExportFeedback('');
    if (open && donorId) load();
  }, [open, donorId]);

  const donor = detail?.donor;
  const safety = detail?.safety;
  const donations = detail?.donationHistory || [];
  const assignments = detail?.assignmentHistory || [];
  const audits = detail?.auditHistory || [];

  const ACTIVE_ASSIGNMENT_STATUSES = ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'];

  const confirmCancelAssignment = async (reason) => {
    if (!cancelAssignmentTarget) return;
    setBusy(true);
    setError('');
    try {
      await adminApi.cancelAssignment(cancelAssignmentTarget._id, reason);
      setCancelAssignmentTarget(null);
      setNotice('Active assignment cancelled safely.');
      await load();
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadDonor = async (format) => {
    setExportBusy(format);
    setExportFeedback('');
    try {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const { exportDonors } = await import('../lib/exports.js');
      await exportDonors([{
        ...donor,
        donationHistory: donations,
        assignmentHistory: assignments,
        eligibility: donor.healthEligibilityDeclaration
          ? 'Self-declared eligible (requires professional assessment)'
          : 'Health eligibility not declared',
      }], format, true);
      setExportFeedback(`Donor profile downloaded as ${format.toUpperCase()}.`);
    } catch (exportError) {
      setExportFeedback(`Download failed: ${exportError.message}`);
    } finally {
      setExportBusy('');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={donor ? `${donor.fullName} · ${donor.bloodGroup}` : 'Donor details'}
      subtitle={donor ? `${donor.district}, ${donor.cityArea}` : 'Loading donor profile…'}
      size="max-w-4xl"
    >
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
      {!detail && !error && <p className="py-10 text-center text-sm text-muted">Loading donor profile…</p>}
      {donor && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-stone-50 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={donor.fullName} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-ink">{donor.fullName}</h3>
                  <Badge>{formatDonorProfileStatus(donor.profileStatus)}</Badge>
                  <Badge>{formatDonorAvailability(donor.availabilityStatus)}</Badge>
                </div>
                <p className="text-xs text-muted">
                  Blood group: <strong>{donor.bloodGroup}</strong> · User account: @{donor.user?.username || 'unknown'} ({donor.accountStatus === 'active' ? 'Active' : 'Inactive'})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadDonor('pdf')}><FileText className="h-3.5 w-3.5" />{exportBusy === 'pdf' ? 'Preparing…' : 'Download PDF'}</Button>
              <Button size="sm" variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadDonor('excel')}><FileSpreadsheet className="h-3.5 w-3.5" />{exportBusy === 'excel' ? 'Preparing…' : 'Download Excel'}</Button>
              <Button size="sm" variant="secondary" onClick={() => onEdit(donor)}><Pencil className="h-3.5 w-3.5" />Edit</Button>
              {donor.profileStatus !== 'Inactive' && donor.accountStatus === 'active' && (
                <Button size="sm" variant="secondary" onClick={() => onToggleAvailability(donor)}>
                  Mark {donor.availabilityStatus === 'Available' ? 'Unavailable' : 'Available'}
                </Button>
              )}
              <Button size="sm" variant={donor.profileStatus === 'Inactive' ? 'success' : 'secondary'} onClick={() => onToggleStatus(donor, safety)}>
                {donor.profileStatus === 'Inactive' ? 'Reactivate' : 'Deactivate'}
              </Button>
              {donor.profileStatus !== 'Inactive' && (
                <Button size="sm" variant="danger" onClick={() => onDelete(donor, safety)}>
                  <Trash2 className="h-3.5 w-3.5" />Delete
                </Button>
              )}
            </div>
          </div>

          {exportFeedback && <p role={exportFeedback.startsWith('Download failed:') ? 'alert' : 'status'} className={`rounded-xl px-3 py-2 text-xs font-semibold ${exportFeedback.startsWith('Download failed:') ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{exportFeedback}</p>}

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Donor profile" contentClassName="px-4 py-2">
              <ReadonlyRow label="Blood group">{donor.bloodGroup}</ReadonlyRow>
              <ReadonlyRow label="Gender">{donor.gender}</ReadonlyRow>
              <ReadonlyRow label="Age / DOB">
                {donor.dateOfBirth ? `${new Date(donor.dateOfBirth).toLocaleDateString()}${donor.age ? ` (${donor.age} yrs)` : ''}` : donor.age ? `${donor.age} years` : '—'}
              </ReadonlyRow>
              <ReadonlyRow label="Mobile">{donor.mobileNumber}</ReadonlyRow>
              <ReadonlyRow label="District / Area">{donor.district}, {donor.cityArea}</ReadonlyRow>
              <ReadonlyRow label="Full address">{donor.fullAddress}</ReadonlyRow>
            </Panel>

            <Panel title="Donation & eligibility status" contentClassName="px-4 py-2">
              <ReadonlyRow label="Profile status"><Badge>{formatDonorProfileStatus(donor.profileStatus)}</Badge></ReadonlyRow>
              <ReadonlyRow label="Availability"><Badge>{formatDonorAvailability(donor.availabilityStatus)}</Badge></ReadonlyRow>
              <ReadonlyRow label="Last Donated Date (Self-reported)">
                {donor.selfReportedLastDonationDate ? (
                  <span>{new Date(donor.selfReportedLastDonationDate).toLocaleDateString()} <span className="ml-1 text-[11px] font-normal text-muted">(Self-reported)</span></span>
                ) : (
                  <span className="text-muted">Not Provided</span>
                )}
              </ReadonlyRow>
              <ReadonlyRow label="Last Confirmed Donation">
                {donor.lastDonatedDate ? (
                  <span>{new Date(donor.lastDonatedDate).toLocaleDateString()} <span className="ml-1 text-[11px] font-normal text-emerald-700">(Confirmed)</span></span>
                ) : (
                  'No confirmed history'
                )}
              </ReadonlyRow>
              <ReadonlyRow label="Days since confirmed">{donor.daysSinceLastDonation ?? '—'}</ReadonlyRow>
              <ReadonlyRow label="Health declaration">{donor.healthEligibilityDeclaration ? 'Declared eligible' : 'Not declared'}</ReadonlyRow>
              <ReadonlyRow label="Share consent">{donor.shareConsent ? 'Granted' : 'Not granted'}</ReadonlyRow>
            </Panel>
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Eligibility and next-donation intervals require qualified professional assessment. Confirmed donation history cannot be silently altered.
          </p>

          <Panel title={`Donation history (${donations.length})`} contentClassName="divide-y divide-stone-100">
            {donations.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">No donation records for this donor.</p>
            ) : (
              donations.map((item) => (
                <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                  <div>
                    <strong>{item.request?.requestCode || 'Request'} · {item.request?.patientName || 'Patient'}</strong>
                    <p className="text-[11px] text-muted">{item.request?.hospitalName || '—'} · confirmed {new Date(item.actualDonationDate).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{item.confirmationStatus}</Badge>
                    <span className="text-muted">{new Date(item.actualDonationDate).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </Panel>

          <Panel title={`Assignments (${assignments.length})`} contentClassName="divide-y divide-stone-100">
            {assignments.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">No assignments recorded for this donor.</p>
            ) : (
              assignments.map((item) => {
                const isActive = ACTIVE_ASSIGNMENT_STATUSES.includes(item.status);
                return (
                  <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                    <div>
                      <strong>{item.bloodRequest?.requestCode || 'Request'} · {item.bloodRequest?.patientName || 'Patient'}</strong>
                      <p className="text-[11px] text-muted">
                        Assigned {new Date(item.assignmentDate || item.createdAt).toLocaleDateString()} · Request status: {item.bloodRequest?.status || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{item.status}</Badge>
                      {isActive && (
                        <Button size="sm" variant="secondary" onClick={() => setCancelAssignmentTarget(item)}>
                          Cancel assignment
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </Panel>

          <Panel title="Donor audit history" contentClassName="divide-y divide-stone-100">
            {audits.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted">No admin audit events recorded yet.</p>
            ) : (
              audits.map((item) => (
                <div key={item._id} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong>{item.action}</strong>
                    <span className="text-[10px] text-muted">{new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-[11px] text-muted">
                    by {item.actor?.fullName || 'Admin'}
                    {item.details?.reason ? ` · Reason: ${item.details.reason}` : ''}
                  </p>
                </div>
              ))
            )}
          </Panel>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelAssignmentTarget)}
        onClose={() => setCancelAssignmentTarget(null)}
        onConfirm={confirmCancelAssignment}
        title="Cancel active assignment"
        subtitle="Resolves an open assignment safely before donor deactivation."
        recordLabel={cancelAssignmentTarget ? `${cancelAssignmentTarget.bloodRequest?.requestCode || 'Request'} · ${cancelAssignmentTarget.status}` : ''}
        description="Cancelling this active assignment notifies the donor and requester and records an audit entry. Confirmed donations are never affected."
        confirmLabel="Cancel assignment"
        confirmVariant="danger"
        requireReason
        reasonLabel="Cancellation reason"
        busy={busy}
        error={error}
      />
    </Modal>
  );
}

export function DonorEditModal({ donor, open, onClose, onSaved }) {
  const [form, setForm] = useState({
    fullName: '', age: '', dateOfBirth: '', gender: 'Male', mobileNumber: '', bloodGroup: 'O+',
    district: '', cityArea: '', fullAddress: '', lastDonationDate: '', availabilityStatus: 'Available',
    healthEligibilityDeclaration: true, shareConsent: true, privacyAcknowledgement: true, reason: '',
  });
  const [correctionDate, setCorrectionDate] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionDonationId, setCorrectionDonationId] = useState('');
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !donor) return;
    setError('');
    setCorrectionOpen(false);
    setCorrectionReason('');
    const confirmedList = donor.donationHistory || [];
    setCorrectionDonationId(confirmedList[0]?._id || '');
    setCorrectionDate(toDateInput(donor.lastDonatedDate));
    setForm({
      fullName: donor.fullName || '',
      age: donor.age ?? '',
      dateOfBirth: toDateInput(donor.dateOfBirth),
      gender: donor.gender || 'Male',
      mobileNumber: donor.mobileNumber || '',
      bloodGroup: donor.bloodGroup || 'O+',
      district: donor.district || '',
      cityArea: donor.cityArea || '',
      fullAddress: donor.fullAddress || '',
      lastDonationDate: toDateInput(donor.selfReportedLastDonationDate ?? donor.lastDonationDate),
      availabilityStatus: donor.availabilityStatus || 'Available',
      healthEligibilityDeclaration: Boolean(donor.healthEligibilityDeclaration),
      shareConsent: Boolean(donor.shareConsent),
      privacyAcknowledgement: Boolean(donor.privacyAcknowledgement),
      reason: '',
    });
  }, [open, donor]);

  const setField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const setCheck = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.checked }));

  const submitProfile = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.age && !form.dateOfBirth) return setError('Age or date of birth is required.');
    if (form.age !== '' && (Number(form.age) < 18 || Number(form.age) > 100)) return setError('Age must be between 18 and 100.');
    if (!/^[0-9+\-\s]{7,15}$/.test(form.mobileNumber.trim())) return setError('Mobile number must be 7–15 digits.');
    if (form.lastDonationDate && form.lastDonationDate > todayLocalInput()) {
      return setError('Self-reported last donated date cannot be in the future.');
    }
    setBusy(true);
    try {
      await adminApi.updateDonor(donor._id, {
        ...form,
        age: form.age === '' ? null : Number(form.age),
        dateOfBirth: form.dateOfBirth || null,
        lastDonationDate: form.lastDonationDate || null,
        ...(form.reason.trim() ? { reason: form.reason.trim() } : {}),
      });
      await onSaved('Donor profile updated.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitDateCorrection = async (event) => {
    event.preventDefault();
    setError('');
    if (correctionReason.trim().length < 4) return setError('Enter an audit reason (minimum 4 characters) to adjust last donation date.');
    setBusy(true);
    try {
      await adminApi.correctDonorLastDonation(donor._id, {
        lastDonationDate: correctionDate || null,
        reason: correctionReason.trim(),
        ...(correctionDonationId ? { donationId: correctionDonationId } : {}),
      });
      await onSaved('Last donation date updated through audited correction.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmedDonations = donor?.donationHistory || [];

  return (
    <Modal open={open} onClose={onClose} title="Edit donor profile" subtitle={donor ? `${donor.fullName} · ${donor.bloodGroup}` : ''} size="max-w-3xl">
      <form onSubmit={submitProfile} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input value={form.fullName} onChange={setField('fullName')} required minLength={2} maxLength={100} className={inputClassName()} /></Field>
          <Field label="Blood group">
            <select value={form.bloodGroup} onChange={setField('bloodGroup')} className={inputClassName()}>
              {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </Field>
          <Field label="Age"><input type="number" min={18} max={100} value={form.age} onChange={setField('age')} className={inputClassName()} /></Field>
          <Field label="Date of birth"><input type="date" value={form.dateOfBirth} max={todayLocalInput()} onChange={setField('dateOfBirth')} className={inputClassName()} /></Field>
          <Field label="Gender">
            <select value={form.gender} onChange={setField('gender')} className={inputClassName()}>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Mobile number"><input value={form.mobileNumber} onChange={setField('mobileNumber')} required maxLength={15} className={inputClassName()} /></Field>
          <Field label="District"><input value={form.district} onChange={setField('district')} required maxLength={100} className={inputClassName()} /></Field>
          <Field label="City / Area"><input value={form.cityArea} onChange={setField('cityArea')} required maxLength={100} className={inputClassName()} /></Field>
        </div>
        <Field label="Address / Locality"><textarea rows={2} value={form.fullAddress} onChange={setField('fullAddress')} required maxLength={300} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Last Donated Date (Self-reported)" hint="Self-reported by donor; separate from confirmed donations. Leave empty if not provided.">
            <input type="date" value={form.lastDonationDate} max={todayLocalInput()} onChange={setField('lastDonationDate')} className={inputClassName()} />
          </Field>
          <Field label="Availability">
            <select value={form.availabilityStatus} onChange={setField('availabilityStatus')} disabled={donor?.profileStatus === 'Inactive'} className={inputClassName()}>
              <option value="Available">Available</option>
              <option value="Not Available">Unavailable</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Audit note (optional)" hint="Recorded in donor audit history.">
            <input value={form.reason} onChange={setField('reason')} maxLength={500} placeholder="Optional reason for edit…" className={inputClassName()} />
          </Field>
          <div className="space-y-2 pt-2 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.healthEligibilityDeclaration} onChange={setCheck('healthEligibilityDeclaration')} />Health eligibility declaration</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.shareConsent} onChange={setCheck('shareConsent')} />Contact sharing consent</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.privacyAcknowledgement} onChange={setCheck('privacyAcknowledgement')} />Privacy acknowledgement</label>
          </div>
        </div>

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
          {confirmedDonations.length > 0 ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => setCorrectionOpen((v) => !v)}>
              <CalendarClock className="h-3.5 w-3.5" />{correctionOpen ? 'Hide confirmed date correction' : 'Audited confirmed donation date correction'}
            </Button>
          ) : <span className="text-[11px] text-muted">No confirmed donation records for this donor.</span>}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save donor profile'}</Button>
          </div>
        </div>
      </form>

      {correctionOpen && (
        <form onSubmit={submitDateCorrection} className="mt-5 space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-start gap-2 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Audited last donation date correction</strong>
              <p className="mt-0.5 leading-5">
                {confirmedDonations.length > 0
                  ? 'This donor has confirmed donation record(s). Updating the date records an approved DonationCorrection and appends to correctionHistory without erasing the original date.'
                  : 'No confirmed donations exist yet. Adjusting the recorded profile date logs an audited correction entry.'}
              </p>
            </div>
          </div>
          {confirmedDonations.length > 0 && (
            <Field label="Confirmed donation record to adjust">
              <select value={correctionDonationId} onChange={(e) => setCorrectionDonationId(e.target.value)} className={inputClassName()}>
                {confirmedDonations.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.request?.requestCode || 'Request'} · {new Date(item.actualDonationDate).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Corrected confirmed donation date">
            <input type="date" value={correctionDate} max={todayLocalInput()} required={confirmedDonations.length > 0} onChange={(e) => setCorrectionDate(e.target.value)} className={inputClassName()} />
          </Field>
          <Field label="Mandatory audit reason">
            <textarea rows={2} value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} required minLength={4} maxLength={1000} placeholder="Explain why this donation date is being corrected…" className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary" disabled={busy || correctionReason.trim().length < 4}>
              {busy ? 'Applying…' : 'Apply audited date correction'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function RequestEditModal({ request, safety, open, onClose, onSaved }) {
  const [form, setForm] = useState({
    patientName: '', bloodGroup: 'O+', requiredDate: '', requiredTime: '09:00',
    urgency: 'Normal', hospitalName: '', hospitalAddress: '', district: '', cityArea: '',
    contactPersonName: '', contactMobileNumber: '', relationshipToPatient: '', additionalInformation: '',
  });
  const [reason, setReason] = useState('');
  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !request) return;
    setError('');
    setReason('');
    setConfirmSensitive(false);
    setForm({
      patientName: request.patientName || '',
      bloodGroup: request.bloodGroup || 'O+',
      requiredDate: toDateInput(request.requiredDate),
      requiredTime: request.requiredTime || '09:00',
      urgency: request.urgency || 'Normal',
      hospitalName: request.hospitalName || '',
      hospitalAddress: request.hospitalAddress || '',
      district: request.district || '',
      cityArea: request.cityArea || '',
      contactPersonName: request.contactPersonName || '',
      contactMobileNumber: request.contactMobileNumber || '',
      relationshipToPatient: request.relationshipToPatient || '',
      additionalInformation: request.additionalInformation || '',
    });
  }, [open, request]);

  const setField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const confirmedDonationCount = safety?.confirmedDonationCount ?? request?.confirmedDonationCount ?? 0;
  const activeAssignments = safety?.activeAssignmentCount ?? request?.assignedDonorCount ?? 0;
  const bloodGroupChanged = Boolean(request && form.bloodGroup !== request.bloodGroup);
  const isSensitiveChange = bloodGroupChanged && activeAssignments > 0;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (bloodGroupChanged && confirmedDonationCount > 0) return setError('Blood group cannot be changed after donations have been confirmed.');
    if (isSensitiveChange && reason.trim().length < 4) return setError('Enter an audit reason (minimum 4 characters) for changing blood group with active assignments.');
    if (isSensitiveChange && !confirmSensitive) {
      setConfirmSensitive(true);
      return;
    }

    setBusy(true);
    try {
      await adminApi.updateRequest(request._id, {
        ...form,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      await onSaved('Blood request updated.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit blood request" subtitle={request ? `${request.requestCode || request._id} · Confirmed donations: ${confirmedDonationCount}` : ''} size="max-w-3xl">
      <form onSubmit={submit} className="space-y-4">
        {confirmedDonationCount > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {confirmedDonationCount} confirmed donation(s) already recorded. Blood group is locked.
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient name"><input value={form.patientName} onChange={setField('patientName')} required maxLength={100} className={inputClassName()} /></Field>
          <Field label="Blood group">
            <select value={form.bloodGroup} onChange={setField('bloodGroup')} disabled={confirmedDonationCount > 0} className={inputClassName()}>
              {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </Field>
          <Field label="Urgency">
            <select value={form.urgency} onChange={setField('urgency')} className={inputClassName()}>
              {URGENCY_LEVELS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </Field>
          <Field label="Required date"><input type="date" value={form.requiredDate} onChange={setField('requiredDate')} required className={inputClassName()} /></Field>
          <Field label="Required time"><input type="time" value={form.requiredTime} onChange={setField('requiredTime')} required className={inputClassName()} /></Field>
          <Field label="Hospital name"><input value={form.hospitalName} onChange={setField('hospitalName')} required maxLength={150} className={inputClassName()} /></Field>
          <Field label="District"><input value={form.district} onChange={setField('district')} required maxLength={100} className={inputClassName()} /></Field>
          <Field label="City / Area"><input value={form.cityArea} onChange={setField('cityArea')} required maxLength={100} className={inputClassName()} /></Field>
          <Field label="Contact person"><input value={form.contactPersonName} onChange={setField('contactPersonName')} required maxLength={100} className={inputClassName()} /></Field>
          <Field label="Contact number"><input value={form.contactMobileNumber} onChange={setField('contactMobileNumber')} required maxLength={15} className={inputClassName()} /></Field>
          <Field label="Relationship to patient"><input value={form.relationshipToPatient} onChange={setField('relationshipToPatient')} required maxLength={80} className={inputClassName()} /></Field>
        </div>
        <Field label="Hospital address"><textarea rows={2} value={form.hospitalAddress} onChange={setField('hospitalAddress')} required maxLength={300} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></Field>
        <Field label="Additional information"><textarea rows={2} value={form.additionalInformation} onChange={setField('additionalInformation')} maxLength={1000} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></Field>
        <Field
          label={isSensitiveChange ? 'Audit reason (required for sensitive change)' : 'Audit note (optional)'}
          hint="Recorded in request audit history."
        >
          <input value={reason} onChange={(e) => setReason(e.target.value)} required={isSensitiveChange} minLength={isSensitiveChange ? 4 : undefined} maxLength={1000} placeholder="Reason for update…" className={inputClassName()} />
        </Field>
        {confirmSensitive && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>Sensitive blood group change detected with active assignments. Click <strong>Confirm & save</strong> to proceed and record this change in audit history.</span>
          </div>
        )}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : confirmSensitive ? 'Confirm & save' : 'Save changes'}</Button>
        </div>
      </form>
    </Modal>
  );
}
