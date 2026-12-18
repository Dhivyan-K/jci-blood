import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle, Archive, ArrowLeft, ArrowRight, Ban, Bell, Check, CheckCircle2, Clock3, Droplet, Eye,
  FileSpreadsheet, FileText, HeartPulse, MapPin, Pencil, Phone, Power, Search, ShieldCheck, Siren, Trash2,
  Trophy, UserRound, Users, XCircle,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { adminApi, api } from '../lib/api.js';
import { useAdminAuth } from '../context/AdminContext.jsx';
import {
  ActionIconButton, Avatar, Badge, Button, ConfirmDialog, DataTable, EmptyState, Field, inputClassName,
  Modal, PageHeading, Panel, SearchBox, SelectBox,
} from '../components/ui.jsx';
import {
  DonorDetailModal, DonorEditModal, RequestEditModal, UserDetailModal, UserEditModal,
  formatDonorAvailability, formatDonorProfileStatus, formatUserStatus,
} from '../components/AdminManagementModals.jsx';

const chartTooltip = { contentStyle: { border: '1px solid #eee8e5', borderRadius: 12, fontSize: 12 } };
const requestStatusColors = {
  'Pending Review': '#f0b429', 'Searching Donors': '#3884d8', 'Donors Assigned': '#5486d6',
  Coordination: '#8b74d8', Completed: '#23956d',
  Rejected: '#c92d42', Cancelled: '#a8a29e', Unfulfilled: '#f08c3c',
};

function PageError({ error, retry }) {
  if (!error) return null;
  return <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>{retry && <button onClick={retry} className="text-xs font-bold underline">Retry</button>}</div>;
}

function LoadingPanel({ text = 'Loading data from the server…' }) {
  return <div className="rounded-2xl border border-stone-200 bg-white px-5 py-12 text-center text-sm text-muted">{text}</div>;
}

function StatusSummary({ label, value }) {
  return <div className="rounded-xl border border-stone-200 bg-white px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-[.1em] text-stone-400">{label}</p><p className="mt-1 font-display text-xl font-extrabold text-ink">{value}</p></div>;
}

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      const [dashboard, inbox] = await Promise.all([adminApi.dashboard(), adminApi.notifications({ limit: 6 })]);
      setData(dashboard);
      setNotifications(inbox.notifications || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 30000);
    return () => window.clearInterval(timer);
  }, [load]);
  if (!data && !error) return <LoadingPanel />;
  const stats = data?.stats || {};
  const statusData = (data?.requestStatuses || []).map((item) => ({ name: item._id, value: item.count, fill: requestStatusColors[item._id] || '#aaa' }));
  const groupData = data?.bloodGroups || [];
  return <>
    <PageHeading eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} title="Dashboard" description="Live overview from the shared JCI Blood Connect database." actions={<Button variant="secondary" onClick={load}>Refresh data</Button>} />
    <PageError error={error} retry={load} />
    {data && <>
      {stats.emergencyRequests > 0 && <Link to="/requests?urgency=Emergency" className="mb-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900"><Siren className="h-5 w-5 shrink-0 text-red-700" /><span className="flex-1 text-sm font-bold">{stats.emergencyRequests} active emergency request(s) require attention</span><ArrowRight className="h-4 w-4" /></Link>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatusSummary label="Total users" value={stats.totalUsers ?? '—'} />
        <StatusSummary label="Total donors" value={stats.totalDonors ?? '—'} />
        <StatusSummary label="Available donors" value={stats.availableDonors ?? '—'} />
        <StatusSummary label="Total blood requests" value={stats.totalRequests ?? '—'} />
        <StatusSummary label="Pending requests" value={stats.pendingRequests ?? '—'} />
        <StatusSummary label="Active requests" value={stats.activeRequests ?? '—'} />
        <StatusSummary label="Completed requests" value={stats.completedRequests ?? '—'} />
        <StatusSummary label="Confirmed donations" value={stats.totalConfirmedDonations ?? '—'} />
        <StatusSummary label="Cancelled requests" value={stats.cancelledRequests ?? '—'} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_.8fr]">
        <Panel title="Blood request status" subtitle="Current request counts from MongoDB">
          {statusData.length ? <div className="grid gap-2 p-5 sm:grid-cols-2">{statusData.map((item) => <div key={item.name} className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.fill }} /><span className="flex-1 text-xs text-stone-700">{item.name}</span><strong className="text-xs">{item.value}</strong></div>)}</div> : <EmptyState icon={HeartPulse} title="No blood requests yet" description="New requests appear here after users submit them." />}
        </Panel>
        <Panel title="Blood group distribution" subtitle="Registered donor profiles">
          {groupData.length ? <div className="h-[270px] p-3"><ResponsiveContainer width="100%" height="100%"><BarChart data={groupData}><CartesianGrid stroke="#f1ecea" vertical={false} /><XAxis dataKey="_id" /><YAxis allowDecimals={false} /><Tooltip {...chartTooltip} /><Bar dataKey="count" name="Donors" fill="#b41e35" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div> : <EmptyState icon={Droplet} title="No donor profiles yet" />}
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Recent blood requests" subtitle="Latest database records" action={<Link to="/requests" className="text-xs font-bold text-wine-700">All requests</Link>}>
          <div className="divide-y divide-stone-100">{(data.recentRequests || []).map((request) => <Link key={request._id} to={`/requests/${request._id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-stone-50"><span className="font-mono text-[11px] font-bold text-wine-700">{request.requestCode || request._id.slice(-8)}</span><span className="min-w-0 flex-1 truncate text-xs font-semibold">{request.patientName} · {request.bloodGroup}</span><Badge>{request.status}</Badge></Link>)}{!data.recentRequests?.length && <EmptyState icon={HeartPulse} title="No recent requests" />}</div>
        </Panel>
        <Panel title="Important notifications" subtitle="Most recent alerts" action={<Link to="/notifications" className="text-xs font-bold text-wine-700">Open inbox</Link>}>
          <div className="divide-y divide-stone-100">{notifications.map((item) => <Link key={item._id} to={notificationTarget(item)} className="flex gap-3 px-5 py-3 hover:bg-stone-50"><Bell className="mt-0.5 h-4 w-4 shrink-0 text-wine-600" /><span className="min-w-0"><span className="block text-xs font-bold">{item.title}</span><span className="mt-1 block line-clamp-2 text-[10px] text-muted">{item.message}</span></span></Link>)}{!notifications.length && <EmptyState icon={Bell} title="No notifications" />}</div>
        </Panel>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="Recent user registrations" subtitle="Newest user accounts">
          <div className="divide-y divide-stone-100">{(data.recentUsers || []).map((user) => <div key={user._id} className="flex items-center gap-3 px-5 py-3"><Avatar name={user.fullName} size="sm" /><span className="min-w-0 flex-1"><strong className="block truncate text-xs">{user.fullName}</strong><span className="text-[10px] text-muted">@{user.username} · {new Date(user.createdAt).toLocaleDateString()}</span></span><Badge>{user.accountStatus}</Badge></div>)}{!data.recentUsers?.length && <EmptyState icon={Users} title="No registered users" />}</div>
        </Panel>
        <Panel title="Recent donor registrations" subtitle="Newest donor profiles">
          <div className="divide-y divide-stone-100">{(data.recentDonors || []).map((donor) => <div key={donor._id} className="flex items-center gap-3 px-5 py-3"><Avatar name={donor.fullName} size="sm" /><span className="min-w-0 flex-1"><strong className="block truncate text-xs">{donor.fullName} · {donor.bloodGroup}</strong><span className="text-[10px] text-muted">{donor.cityArea}, {donor.district}</span></span><span className="text-[10px] text-muted">{new Date(donor.createdAt).toLocaleDateString()}</span></div>)}{!data.recentDonors?.length && <EmptyState icon={Droplet} title="No donor profiles" />}</div>
        </Panel>
      </div>
      <Panel className="mt-5" title="Recent donation confirmations" subtitle="Only requester-confirmed actual donations are included">
        <div className="divide-y divide-stone-100">{(data.recentDonations || []).map((donation) => <div key={donation._id} className="flex flex-wrap items-center gap-3 px-5 py-3"><CheckCircle2 className="h-4 w-4 text-emerald-700" /><span className="min-w-0 flex-1 text-xs font-semibold">{donation.donor?.fullName || 'Donor'} · {donation.request?.requestCode || donation.request?.patientName}</span><span className="text-[10px] text-muted">{new Date(donation.actualDonationDate).toLocaleDateString()}</span></div>)}{!data.recentDonations?.length && <EmptyState icon={CheckCircle2} title="No confirmed donations yet" description="Accepted assignments do not count as donations." />}</div>
      </Panel>
      <AwarenessPanel />
    </>}
  </>;
}

function AwarenessPanel() {
  return <Panel className="mt-5" title="Blood donation awareness" subtitle="General educational reference only">
    <div className="grid gap-5 p-5 lg:grid-cols-3">
      <div><h3 className="text-xs font-extrabold text-ink">ABO/Rh red-cell reference</h3><p className="mt-2 text-[11px] leading-5 text-muted">As a simplified red-cell reference, O− is commonly described as a red-cell donor type for all ABO/Rh groups and AB+ as a recipient type for all groups. Actual transfusions require blood-bank testing and clinical approval.</p></div>
      <div><h3 className="text-xs font-extrabold text-ink">Eligibility and intervals</h3><p className="mt-2 text-[11px] leading-5 text-muted">Eligibility depends on donation component, health, local standards and professional assessment. This app does not calculate eligibility or a next-donation date. Ask a qualified collection professional.</p></div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3"><h3 className="text-xs font-extrabold text-amber-900">Medical disclaimer</h3><p className="mt-2 text-[11px] leading-5 text-amber-900">This reference is not medical advice, screening, crossmatching or a transfusion decision. Red-cell compatibility is not the same as plasma or platelet compatibility. Qualified healthcare/blood-bank professionals determine safety.</p></div>
    </div>
  </Panel>;
}

export function UsersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [viewUserId, setViewUserId] = useState(null);
  const [editUser, setEditUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setResult(await adminApi.users({ search, status, limit: 200 })); }
    catch (e) { setError(e.message); }
  }, [search, status]);
  useEffect(() => { load(); }, [load]);

  const handleSaved = async (message) => {
    setNotice(message);
    await load();
  };

  const confirmStatusChange = async (reason) => {
    if (!statusTarget) return;
    const next = statusTarget.accountStatus === 'active' ? 'disabled' : 'active';
    setBusy(true);
    setDialogError('');
    setNotice('');
    try {
      await adminApi.setUserStatus(statusTarget._id, next, reason);
      setNotice(`Account ${next === 'active' ? 'activated' : 'deactivated'}.`);
      setStatusTarget(null);
      setViewUserId(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmDelete = async (reason) => {
    if (!deleteTarget) return;
    setBusy(true);
    setDialogError('');
    setNotice('');
    try {
      const response = await adminApi.deleteUser(deleteTarget.user._id, { reason, mode: 'auto' });
      setNotice(response?.message || 'User account processed.');
      setDeleteTarget(null);
      setViewUserId(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const rows = result?.users || [];
  return <>
    <PageHeading eyebrow="Community accounts" title="Users" description="Search, inspect, edit, activate/deactivate, and safely remove user accounts." />
    <PageError error={error} retry={load} />
    {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</p>}
    <Panel>
      <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, username, email, phone, location…" className="sm:max-w-sm" />
        <SelectBox value={status} onChange={setStatus} options={[{ value: '', label: 'All account states' }, { value: 'active', label: 'Active' }, { value: 'disabled', label: 'Inactive' }, { value: 'deleted', label: 'Soft-deleted' }]} />
      </div>
      {!result && !error ? <LoadingPanel /> : <DataTable pageSize={10} rows={rows} columns={[
        { key: 'fullName', sortKey: 'fullName', label: 'Member', render: (user) => <button type="button" className="flex items-center gap-3 text-left" onClick={() => setViewUserId(user._id)}><Avatar name={user.fullName} size="sm" /><span><strong className="block text-xs hover:text-wine-700">{user.fullName}</strong><span className="text-[10px] text-muted">@{user.username}</span></span></button> },
        { key: 'contact', label: 'Contact & location', render: (user) => <span className="text-xs"><span className="block">{user.mobileNumber || user.email || '—'}</span><span className="text-[10px] text-muted">{[user.cityArea, user.district].filter(Boolean).join(', ') || 'No location saved'}</span></span> },
        { key: 'donorProfile', label: 'Donor profile', render: (user) => user.donorProfile ? <span className="text-xs"><strong>{user.donorProfile.bloodGroup}</strong> · {user.donorProfile.cityArea}, {user.donorProfile.district}<span className="ml-1.5 inline-block"><Badge>{formatDonorProfileStatus(user.donorProfile.profileStatus)}</Badge></span></span> : <span className="text-xs text-muted">Not registered</span> },
        { key: 'requestCount', sortKey: 'requestCount', label: 'Requests' },
        { key: 'createdAt', sortKey: 'createdAt', label: 'Registered', render: (user) => new Date(user.createdAt).toLocaleDateString() },
        { key: 'accountStatus', label: 'Status', render: (user) => <div className="flex flex-wrap gap-1"><Badge>{formatUserStatus(user)}</Badge>{user.isDeleted && <Badge>Archived</Badge>}</div> },
        { key: 'actions', label: 'Actions', render: (user) => (
          <div className="flex items-center gap-1">
            <ActionIconButton label="View user details" onClick={() => setViewUserId(user._id)}><Eye className="h-4 w-4" /></ActionIconButton>
            <ActionIconButton label="Edit user" tone="wine" onClick={() => setEditUser(user)}><Pencil className="h-4 w-4" /></ActionIconButton>
            <ActionIconButton
              label={user.accountStatus === 'active' ? 'Deactivate user account' : 'Activate user account'}
              tone={user.accountStatus === 'active' ? 'amber' : 'emerald'}
              onClick={() => { setDialogError(''); setStatusTarget(user); }}
            >
              <Power className="h-4 w-4" />
            </ActionIconButton>
            {!user.isDeleted && (
              <ActionIconButton label="Delete user account" tone="danger" onClick={() => { setDialogError(''); setDeleteTarget({ user, safety: null }); }}>
                <Trash2 className="h-4 w-4" />
              </ActionIconButton>
            )}
          </div>
        ) },
      ]} emptyMessage="No users match these filters." />}
    </Panel>

    <UserDetailModal
      userId={viewUserId}
      open={Boolean(viewUserId)}
      onClose={() => setViewUserId(null)}
      onEdit={(user) => { setViewUserId(null); setEditUser(user); }}
      onToggleStatus={(user) => { setDialogError(''); setStatusTarget(user); }}
      onDelete={(user, safety) => { setDialogError(''); setDeleteTarget({ user, safety }); }}
    />

    <UserEditModal
      user={editUser}
      open={Boolean(editUser)}
      onClose={() => setEditUser(null)}
      onSaved={handleSaved}
    />

    <ConfirmDialog
      open={Boolean(statusTarget)}
      onClose={() => setStatusTarget(null)}
      onConfirm={confirmStatusChange}
      title={statusTarget?.accountStatus === 'active' ? 'Deactivate user account' : 'Activate user account'}
      subtitle="Account activation status is enforced immediately by backend authentication."
      recordLabel={statusTarget ? `${statusTarget.fullName} (@${statusTarget.username})` : ''}
      description={statusTarget?.accountStatus === 'active'
        ? 'Deactivating this account blocks sign-in while preserving all donor, blood request, donation, and audit records.'
        : 'Activating this account restores sign-in access for this user.'}
      confirmLabel={statusTarget?.accountStatus === 'active' ? 'Deactivate account' : 'Activate account'}
      confirmVariant={statusTarget?.accountStatus === 'active' ? 'danger' : 'success'}
      showReason
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={Boolean(deleteTarget)}
      onClose={() => setDeleteTarget(null)}
      onConfirm={confirmDelete}
      title="Delete user account"
      subtitle="Historical records are automatically protected."
      recordLabel={deleteTarget ? `${deleteTarget.user.fullName} (@${deleteTarget.user.username})` : ''}
      description="If this account has no donor profile, blood requests, assignments, or confirmed donations, it will be permanently deleted. Otherwise, the backend will safely soft-delete and deactivate the account while retaining all historical and audit records."
      warning={deleteTarget && (deleteTarget.user.donorProfile || deleteTarget.user.requestCount > 0 || deleteTarget.safety?.hasHistoricalRecords)
        ? 'This account has associated donor or blood request history. Permanent deletion is blocked; confirming will safely soft-delete and deactivate the account instead.'
        : null}
      confirmLabel={deleteTarget && (deleteTarget.user.donorProfile || deleteTarget.user.requestCount > 0 || deleteTarget.safety?.hasHistoricalRecords) ? 'Soft-delete & deactivate' : 'Confirm delete'}
      confirmVariant="danger"
      showReason
      reasonLabel="Deletion reason"
      busy={busy}
      error={dialogError}
    />
  </>;
}

export function DonorsPage() {
  const [search, setSearch] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [district, setDistrict] = useState('');
  const [availability, setAvailability] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [donors, setDonors] = useState(null);
  const [tableSort, setTableSort] = useState(null);
  const [exportBusy, setExportBusy] = useState('');
  const [rankingOpen, setRankingOpen] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewDonorId, setViewDonorId] = useState(null);
  const [editDonor, setEditDonor] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const list = await adminApi.donors({ bloodGroup, district, availability, eligibility, search });
      setDonors(list);
    } catch (e) { setError(e.message); }
  }, [bloodGroup, district, availability, eligibility, search]);
  useEffect(() => { load(); }, [load]);

  const handleSaved = async (message) => {
    setNotice(message);
    await load();
  };

  const downloadDonors = async (format) => {
    setExportBusy(format);
    setError('');
    setNotice('');
    try {
      const list = await adminApi.donors({ bloodGroup, district, availability, eligibility, search });
      const { exportDonors, sortExportRows } = await import('../lib/exports.js');
      await exportDonors(sortExportRows(list, tableSort), format);
      setNotice(`Downloaded ${list.length} donor record(s) as ${format.toUpperCase()}.`);
    } catch (exportError) {
      setError(`Donor export failed: ${exportError.message}`);
    } finally {
      setExportBusy('');
    }
  };

  const updateAvailability = async (donor) => {
    const next = donor.availabilityStatus === 'Available' ? 'Not Available' : 'Available';
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await adminApi.setDonorAvailability(donor._id, next);
      setNotice(`${donor.fullName} marked ${next === 'Available' ? 'Available' : 'Unavailable'}.`);
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const confirmDonorStatus = async (reason) => {
    if (!statusTarget) return;
    const next = statusTarget.donor.profileStatus === 'Inactive' ? 'Active' : 'Inactive';
    setBusy(true);
    setDialogError('');
    setNotice('');
    try {
      await adminApi.setDonorStatus(statusTarget.donor._id, next, reason);
      setNotice(`Donor profile ${next === 'Active' ? 'reactivated' : 'deactivated'}.`);
      setStatusTarget(null);
      setViewDonorId(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmDeleteDonor = async (reason) => {
    if (!deleteTarget) return;
    setBusy(true);
    setDialogError('');
    setNotice('');
    try {
      const res = await adminApi.deleteDonor(deleteTarget.donor._id, { reason, mode: 'auto' });
      setNotice(res?.message || 'Donor profile updated.');
      setDeleteTarget(null);
      setViewDonorId(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const availableDistricts = [...new Set((donors || []).map((donor) => donor.district))].sort();
  return <>
    <PageHeading eyebrow="Donor profiles" title="Donors" description="Manage donor profiles, availability, donation history, and assignments. Confirmed donation history is always preserved." actions={<>
      <Button variant="secondary" disabled={Boolean(exportBusy)} onClick={() => setRankingOpen(true)}><Trophy className="h-4 w-4" />Top Donors</Button>
      <Button variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadDonors('pdf')}><FileText className="h-4 w-4" />{exportBusy === 'pdf' ? 'Preparing PDF…' : 'Download All PDF'}</Button>
      <Button variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadDonors('excel')}><FileSpreadsheet className="h-4 w-4" />{exportBusy === 'excel' ? 'Preparing Excel…' : 'Download All Excel'}</Button>
    </>} />
    <PageError error={error} retry={load} />
    {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</p>}
    <Panel>
      <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, group, district, city…" />
        <SelectBox value={bloodGroup} onChange={setBloodGroup} options={[{ value: '', label: 'All blood groups' }, ...['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((value) => ({ value, label: value }))]} />
        <SelectBox value={district} onChange={setDistrict} options={[{ value: '', label: 'All districts' }, ...availableDistricts.map((value) => ({ value, label: value }))]} />
        <SelectBox value={availability} onChange={setAvailability} options={[{ value: '', label: 'All availability' }, { value: 'Available', label: 'Available' }, { value: 'Not Available', label: 'Unavailable' }]} />
        <SelectBox value={eligibility} onChange={setEligibility} options={[{ value: '', label: 'All eligibility states' }, { value: 'declared', label: 'Declared eligible' }, { value: 'undeclared', label: 'Not declared' }, { value: 'inactive', label: 'Inactive profile/account' }]} />
      </div>
      {!donors && !error ? <LoadingPanel /> : <DataTable pageSize={10} rows={donors || []} onSortChange={setTableSort} columns={[
        { key: 'fullName', sortKey: 'fullName', label: 'Donor', render: (donor) => <button type="button" className="flex items-center gap-3 text-left" onClick={() => setViewDonorId(donor._id)}><Avatar name={donor.fullName} size="sm" /><span><strong className="block text-xs hover:text-wine-700">{donor.fullName}</strong><span className="text-[10px] text-muted">{donor.bloodGroup} · {donor.mobileNumber}</span></span></button> },
        { key: 'age', label: 'Age / DOB', render: (donor) => donor.dateOfBirth ? new Date(donor.dateOfBirth).toLocaleDateString() : donor.age ? `${donor.age} yrs` : '—' },
        { key: 'district', sortKey: 'district', label: 'Location', render: (donor) => <span className="text-xs">{donor.district}, {donor.cityArea}</span> },
        { key: 'profileStatus', label: 'Profile', render: (donor) => <Badge>{formatDonorProfileStatus(donor.profileStatus)}</Badge> },
        { key: 'availabilityStatus', label: 'Availability', render: (donor) => <Badge>{formatDonorAvailability(donor.availabilityStatus)}</Badge> },
        { key: 'selfReportedLastDonationDate', sortKey: 'selfReportedLastDonationDate', label: 'Last donated date', render: (donor) => donor.selfReportedLastDonationDate ? <span className="text-xs">{new Date(donor.selfReportedLastDonationDate).toLocaleDateString()}<span className="block text-[10px] text-muted">Self-reported</span></span> : <span className="text-xs text-muted">Not Provided</span> },
        { key: 'lastDonatedDate', sortKey: 'lastDonatedDate', label: 'Confirmed history', render: (donor) => donor.lastDonatedDate ? <span className="text-xs"><strong>{donor.completedDonationCount}</strong> confirmed<span className="block text-[10px] text-emerald-700">Last: {new Date(donor.lastDonatedDate).toLocaleDateString()} ({donor.daysSinceLastDonation ?? 0}d ago)</span></span> : <span className="text-xs text-muted">0 confirmed</span> },
        { key: 'activeAssignmentCount', sortKey: 'activeAssignmentCount', label: 'Active assign.' },
        { key: 'actions', label: 'Actions', render: (donor) => {
          const isInactive = donor.profileStatus === 'Inactive';
          const canToggleAvail = !isInactive && donor.accountStatus === 'active';
          return (
            <div className="flex items-center gap-1">
              <ActionIconButton label="View donor details" onClick={() => setViewDonorId(donor._id)}><Eye className="h-4 w-4" /></ActionIconButton>
              <ActionIconButton label="Edit donor profile" tone="wine" onClick={() => setEditDonor(donor)}><Pencil className="h-4 w-4" /></ActionIconButton>
              {canToggleAvail && (
                <ActionIconButton
                  label={donor.availabilityStatus === 'Available' ? 'Mark donor unavailable' : 'Mark donor available'}
                  tone={donor.availabilityStatus === 'Available' ? 'amber' : 'emerald'}
                  disabled={busy}
                  onClick={() => updateAvailability(donor)}
                >
                  <Droplet className="h-4 w-4" />
                </ActionIconButton>
              )}
              <ActionIconButton
                label={isInactive ? 'Reactivate donor profile' : 'Deactivate donor profile'}
                tone={isInactive ? 'emerald' : 'amber'}
                onClick={() => { setDialogError(''); setStatusTarget({ donor }); }}
              >
                <Power className="h-4 w-4" />
              </ActionIconButton>
              {!isInactive && (
                <ActionIconButton label="Delete or deactivate donor" tone="danger" onClick={() => { setDialogError(''); setDeleteTarget({ donor }); }}>
                  <Trash2 className="h-4 w-4" />
                </ActionIconButton>
              )}
            </div>
          );
        } },
      ]} emptyMessage="No donors match these filters." />}
    </Panel>

    <DonorRankingModal open={rankingOpen} onClose={() => setRankingOpen(false)} />

    <DonorDetailModal
      donorId={viewDonorId}
      open={Boolean(viewDonorId)}
      onClose={() => setViewDonorId(null)}
      onEdit={(donor) => { setViewDonorId(null); setEditDonor(donor); }}
      onToggleAvailability={updateAvailability}
      onToggleStatus={(donor, safety) => { setDialogError(''); setStatusTarget({ donor, safety }); }}
      onDelete={(donor, safety) => { setDialogError(''); setDeleteTarget({ donor, safety }); }}
      onChanged={load}
    />

    <DonorEditModal
      donor={editDonor}
      open={Boolean(editDonor)}
      onClose={() => setEditDonor(null)}
      onSaved={handleSaved}
    />

    <ConfirmDialog
      open={Boolean(statusTarget)}
      onClose={() => setStatusTarget(null)}
      onConfirm={confirmDonorStatus}
      title={statusTarget?.donor.profileStatus === 'Inactive' ? 'Reactivate donor profile' : 'Deactivate donor profile'}
      subtitle="Donor profile status controls matching eligibility."
      recordLabel={statusTarget ? `${statusTarget.donor.fullName} · ${statusTarget.donor.bloodGroup}` : ''}
      description={statusTarget?.donor.profileStatus === 'Inactive'
        ? 'Reactivating allows this donor profile to become Available for blood request matching again.'
        : 'Deactivating marks the donor profile Inactive and Unavailable while preserving all donation and assignment history.'}
      warning={statusTarget && statusTarget.donor.profileStatus !== 'Inactive' && statusTarget.donor.activeAssignmentCount > 0
        ? `This donor currently has ${statusTarget.donor.activeAssignmentCount} active assignment(s). Resolve or cancel active assignments in Donor Details first; backend will block deactivation until resolved.`
        : null}
      confirmLabel={statusTarget?.donor.profileStatus === 'Inactive' ? 'Reactivate profile' : 'Deactivate profile'}
      confirmVariant={statusTarget?.donor.profileStatus === 'Inactive' ? 'success' : 'danger'}
      showReason
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={Boolean(deleteTarget)}
      onClose={() => setDeleteTarget(null)}
      onConfirm={confirmDeleteDonor}
      title="Delete / deactivate donor profile"
      subtitle="Active assignments must be resolved first; historical records are preserved."
      recordLabel={deleteTarget ? `${deleteTarget.donor.fullName} · ${deleteTarget.donor.bloodGroup}` : ''}
      description="Unused donor profiles with no assignment or donation history are permanently deleted (without deleting the user account). Donors with history are safely deactivated instead."
      warning={deleteTarget && deleteTarget.donor.activeAssignmentCount > 0
        ? `Warning: This donor has ${deleteTarget.donor.activeAssignmentCount} active assignment(s). Open Donor Details to safely cancel/resolve active assignments before deactivating.`
        : deleteTarget && (deleteTarget.donor.completedDonationCount > 0 || (deleteTarget.donor.assignmentHistory?.length || 0) > 0)
          ? 'This donor has confirmed donations or assignment history. Confirming will deactivate the profile and preserve all historical records.'
          : null}
      confirmLabel={deleteTarget && (deleteTarget.donor.completedDonationCount > 0 || (deleteTarget.donor.assignmentHistory?.length || 0) > 0) ? 'Deactivate profile' : 'Confirm delete'}
      confirmVariant="danger"
      showReason
      reasonLabel="Reason"
      busy={busy}
      error={dialogError}
    />
  </>;
}

function DonorRankingModal({ open, onClose }) {
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [topOnly, setTopOnly] = useState(true);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setError('');
    try {
      const result = await adminApi.donorRanking({ search, showAll: String(showAll), limit: topOnly ? '10' : 'all' });
      setRows(result || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [open, search, showAll, topOnly]);

  useEffect(() => { load(); }, [load]);

  const downloadRanking = async (format) => {
    setBusy(format);
    setError('');
    setNotice('');
    try {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const { exportDonorRanking } = await import('../lib/exports.js');
      await exportDonorRanking(rows, format);
      setNotice(`Downloaded ${rows.length} ranked donor(s) as ${format.toUpperCase()}.`);
    } catch (exportError) {
      setError(`Ranking export failed: ${exportError.message}`);
    } finally {
      setBusy('');
    }
  };

  return <Modal open={open} onClose={onClose} title="Top Donors" subtitle="Ranked by verified confirmed donation records, never self-reported dates." size="max-w-5xl">
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
    {notice && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <SearchBox value={search} onChange={setSearch} placeholder="Search donor, blood group, district…" className="min-w-[220px] flex-1" />
      <Button variant={topOnly ? 'primary' : 'secondary'} size="sm" onClick={() => setTopOnly(true)}>Top 10</Button>
      <Button variant={!topOnly ? 'primary' : 'secondary'} size="sm" onClick={() => setTopOnly(false)}>Full ranking</Button>
      <label className="flex items-center gap-2 px-2 text-xs font-semibold text-muted">
        <input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
        Include donors with zero confirmed donations
      </label>
      <Button size="sm" variant="secondary" disabled={Boolean(busy) || loading} onClick={() => downloadRanking('pdf')}>
        <FileText className="h-4 w-4" />{busy === 'pdf' ? 'Preparing…' : 'Export PDF'}
      </Button>
      <Button size="sm" variant="secondary" disabled={Boolean(busy) || loading} onClick={() => downloadRanking('excel')}>
        <FileSpreadsheet className="h-4 w-4" />{busy === 'excel' ? 'Preparing…' : 'Export Excel'}
      </Button>
    </div>
    {loading ? <LoadingPanel text="Loading confirmed donation ranking…" /> : <DataTable
      pageSize={10}
      rows={rows}
      columns={[
        { key: 'rank', label: 'Rank' },
        { key: 'fullName', label: 'Donor' },
        { key: 'bloodGroup', label: 'Blood group' },
        { key: 'district', label: 'District' },
        { key: 'confirmedDonationCount', label: 'Confirmed donations' },
        { key: 'mostRecentDonationDate', label: 'Most recent verified donation', render: (row) => row.mostRecentDonationDate ? new Date(row.mostRecentDonationDate).toLocaleDateString() : '—' },
      ]}
      emptyMessage="No donors match this ranking."
    />}
  </Modal>;
}

const TERMINAL_STATUSES = ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'];

export function RequestsPage() {
  const { requestId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [urgency, setUrgency] = useState(searchParams.get('urgency') || '');
  const [archived, setArchived] = useState('all');
  const [requests, setRequests] = useState(null);
  const [tableSort, setTableSort] = useState(null);
  const [exportBusy, setExportBusy] = useState('');
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await adminApi.requests({ search, status, bloodGroup, urgency, archived, limit: 200 });
      setRequests(result.requests);
      setPagination(result.pagination);
    } catch (e) { setError(e.message); }
  }, [search, status, bloodGroup, urgency, archived]);
  useEffect(() => { load(); }, [load]);

  const handleSaved = async (message) => {
    setNotice(message);
    await load();
  };

  const downloadRequests = async (format) => {
    setExportBusy(format);
    setError('');
    setNotice('');
    try {
      const data = await adminApi.exportRequests({ search, status, bloodGroup, urgency, archived });
      const { exportRequests, sortExportRows } = await import('../lib/exports.js');
      data.requests = sortExportRows(data.requests || [], tableSort);
      await exportRequests(data, format);
      setNotice(`Downloaded ${data.requests.length} blood request(s) as ${format.toUpperCase()}.`);
    } catch (exportError) {
      setError(`Blood request export failed: ${exportError.message}`);
    } finally {
      setExportBusy('');
    }
  };

  const confirmCancel = async (reason) => {
    if (!cancelTarget) return;
    setBusy(true); setDialogError(''); setNotice('');
    try {
      await adminApi.cancelRequest(cancelTarget._id, reason);
      setNotice(`Request ${cancelTarget.requestCode || ''} cancelled safely.`);
      setCancelTarget(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmArchive = async (reason) => {
    if (!archiveTarget) return;
    setBusy(true); setDialogError(''); setNotice('');
    try {
      await adminApi.archiveRequest(archiveTarget._id, reason);
      setNotice(`Request ${archiveTarget.requestCode || ''} archived.`);
      setArchiveTarget(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmDelete = async (reason) => {
    if (!deleteTarget) return;
    setBusy(true); setDialogError(''); setNotice('');
    try {
      const res = await adminApi.deleteRequest(deleteTarget._id, { reason });
      setNotice(res?.message || 'Blood request deleted.');
      setDeleteTarget(null);
      await load();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const rows = requests || [];
  return <>
    <PageHeading eyebrow="Review and coordinate" title="Blood Requests" description="Review, edit, assign donors, safely cancel, or archive blood requests while preserving donation records." actions={<>
      <Button variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadRequests('pdf')}><FileText className="h-4 w-4" />{exportBusy === 'pdf' ? 'Preparing PDF…' : 'Download All PDF'}</Button>
      <Button variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadRequests('excel')}><FileSpreadsheet className="h-4 w-4" />{exportBusy === 'excel' ? 'Preparing Excel…' : 'Download All Excel'}</Button>
    </>} />
    <PageError error={error} retry={load} />
    {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{notice}</p>}
    <Panel>
      <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-2 xl:grid-cols-5">
        <SearchBox value={search} onChange={setSearch} placeholder="Search code, patient, hospital, requester…" />
        <SelectBox value={status} onChange={setStatus} options={[
          { value: '', label: 'All request statuses' },
          { value: 'Pending Review', label: 'Pending Review' },
          { value: 'Searching Donors', label: 'Approved (Searching Donors)' },
          { value: 'Donors Assigned', label: 'Donors Assigned' },
          { value: 'Coordination', label: 'Coordination' },
          { value: 'Completed', label: 'Completed' },
          { value: 'Rejected', label: 'Rejected' },
          { value: 'Cancelled', label: 'Cancelled' },
          { value: 'Unfulfilled', label: 'Unfulfilled' },
        ]} />
        <SelectBox value={bloodGroup} onChange={setBloodGroup} options={[{ value: '', label: 'All blood groups' }, ...['A+','A-','B+','B-','AB+','AB-','O+','O-'].map((value) => ({ value, label: value }))]} />
        <SelectBox value={urgency} onChange={setUrgency} options={[{ value: '', label: 'All urgency levels' }, ...['Emergency','Urgent','Normal'].map((value) => ({ value, label: value }))]} />
        <SelectBox value={archived} onChange={setArchived} options={[{ value: 'all', label: 'All (incl. archived)' }, { value: 'active', label: 'Unarchived only' }, { value: 'archived', label: 'Archived only' }]} />
      </div>
      {!requests && !error ? <LoadingPanel /> : <DataTable pageSize={12} rows={rows} onSortChange={setTableSort} columns={[
        { key: 'requestCode', sortKey: 'requestCode', label: 'Request', render: (item) => <button type="button" onClick={() => navigate(`/requests/${item._id}`)} className="font-mono text-xs font-bold text-wine-700 hover:underline">{item.requestCode || item._id}</button> },
        { key: 'patientName', sortKey: 'patientName', label: 'Patient / requester', render: (item) => <span className="text-xs"><strong>{item.patientName}</strong><span className="block text-[10px] text-muted">by {item.requester?.fullName || 'Member'}</span></span> },
        { key: 'bloodGroup', label: 'Blood details', render: (item) => <span className="text-xs font-semibold">{item.bloodGroup}<span className="block text-[10px] font-normal text-muted">{item.confirmedDonationCount || 0} confirmed donation(s)</span></span> },
        { key: 'hospitalName', label: 'Hospital / location', render: (item) => <span className="text-xs">{item.hospitalName}<span className="block text-[10px] text-muted">{item.district} · {item.cityArea}</span></span> },
        { key: 'requiredDate', sortKey: 'requiredDate', label: 'Required', render: (item) => <span className="text-xs">{new Date(item.requiredDate).toLocaleDateString()}<span className="block text-[10px] text-muted">{item.requiredTime}</span></span> },
        { key: 'urgency', label: 'Urgency', render: (item) => <Badge>{item.urgency}</Badge> },
        { key: 'status', label: 'Status', render: (item) => <div className="flex flex-wrap gap-1"><Badge>{item.status === 'Searching Donors' ? 'Approved' : item.status}</Badge>{item.isArchived && <Badge>Archived</Badge>}</div> },
        { key: 'assignedDonorCount', label: 'Donors', render: (item) => item.assignedDonorCount || 0 },
        { key: 'actions', label: 'Actions', render: (item) => {
          const isTerminal = TERMINAL_STATUSES.includes(item.status);
          const canEdit = !item.isArchived && !isTerminal;
          const canCancel = !item.isArchived && !isTerminal;
          const canArchive = !item.isArchived && isTerminal;
          const canDelete = Boolean(item.canHardDelete);
          return (
            <div className="flex items-center gap-1">
              <ActionIconButton label="View request details" onClick={() => navigate(`/requests/${item._id}`)}><Eye className="h-4 w-4" /></ActionIconButton>
              {canEdit && <ActionIconButton label="Edit blood request" tone="wine" onClick={() => setEditTarget(item)}><Pencil className="h-4 w-4" /></ActionIconButton>}
              {canCancel && <ActionIconButton label="Cancel request" tone="amber" onClick={() => { setDialogError(''); setCancelTarget(item); }}><Ban className="h-4 w-4" /></ActionIconButton>}
              {canArchive && <ActionIconButton label="Archive request" onClick={() => { setDialogError(''); setArchiveTarget(item); }}><Archive className="h-4 w-4" /></ActionIconButton>}
              {canDelete && <ActionIconButton label="Delete request" tone="danger" onClick={() => { setDialogError(''); setDeleteTarget(item); }}><Trash2 className="h-4 w-4" /></ActionIconButton>}
            </div>
          );
        } },
      ]} emptyMessage="No requests match these filters." />}
      {pagination && <p className="border-t border-stone-100 px-5 py-3 text-xs text-muted">{pagination.total} request(s) · page {pagination.page} of {pagination.pages || 1}</p>}
    </Panel>

    <RequestDetail
      requestId={requestId}
      onClose={() => navigate('/requests')}
      onChanged={load}
      onFindDonors={() => navigate(`/requests/${requestId}/find-donors`, { state: { returnTo: `/requests/${requestId}` } })}
      assignmentSuccess={Boolean(location.state?.assignmentSuccess)}
    />

    <RequestEditModal
      request={editTarget}
      open={Boolean(editTarget)}
      onClose={() => setEditTarget(null)}
      onSaved={handleSaved}
    />

    <ConfirmDialog
      open={Boolean(cancelTarget)}
      onClose={() => setCancelTarget(null)}
      onConfirm={confirmCancel}
      title="Cancel blood request"
      subtitle="Cancels active donor assignments and notifies the requester."
      recordLabel={cancelTarget ? `${cancelTarget.requestCode || cancelTarget._id} · ${cancelTarget.patientName} (${cancelTarget.bloodGroup})` : ''}
      description="Cancelling marks this request Cancelled and cancels any open donor assignments. Confirmed donation records are preserved."
      confirmLabel="Cancel request"
      confirmVariant="danger"
      requireReason
      reasonLabel="Mandatory cancellation reason"
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={Boolean(archiveTarget)}
      onClose={() => setArchiveTarget(null)}
      onConfirm={confirmArchive}
      title="Archive blood request"
      subtitle="Preserves all donations, assignments, and audit logs."
      recordLabel={archiveTarget ? `${archiveTarget.requestCode || archiveTarget._id} · ${archiveTarget.patientName}` : ''}
      description="Archiving hides this closed request from active queues while retaining all donation, assignment, and audit history."
      confirmLabel="Archive request"
      confirmVariant="primary"
      requireReason
      reasonLabel="Archive reason"
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={Boolean(deleteTarget)}
      onClose={() => setDeleteTarget(null)}
      onConfirm={confirmDelete}
      title="Delete blood request"
      subtitle="Only uncoordinated requests with no assignments or donations can be deleted."
      recordLabel={deleteTarget ? `${deleteTarget.requestCode || deleteTarget._id} · ${deleteTarget.patientName}` : ''}
      description="This request has no assigned donors or confirmed donations and will be permanently removed. An audit snapshot will remain in the audit log."
      confirmLabel="Delete request"
      confirmVariant="danger"
      showReason
      reasonLabel="Deletion reason"
      busy={busy}
      error={dialogError}
    />
  </>;
}

export function FindDonorsPage() {
  const { requestId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [search, setSearch] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [district, setDistrict] = useState('');
  const [availability, setAvailability] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [viewDonorId, setViewDonorId] = useState(null);
  const [donorDetails, setDonorDetails] = useState(null);
  const [donorDetailsLoading, setDonorDetailsLoading] = useState(false);
  const [donorDetailsError, setDonorDetailsError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDetail(null);
    setDonors([]);
    setSelectedIds([]);
    Promise.all([adminApi.request(requestId), adminApi.matchingDonors(requestId)])
      .then(([requestDetail, matchingDonors]) => {
        if (!active) return;
        setDetail(requestDetail);
        setDonors(matchingDonors || []);
      })
      .catch((loadError) => active && setError(loadError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [requestId]);

  useEffect(() => {
    if (!viewDonorId) return undefined;
    let active = true;
    setDonorDetails(null);
    setDonorDetailsError('');
    setDonorDetailsLoading(true);
    adminApi.donor(viewDonorId)
      .then((result) => active && setDonorDetails(result))
      .catch((detailsError) => active && setDonorDetailsError(detailsError.message))
      .finally(() => active && setDonorDetailsLoading(false));
    return () => { active = false; };
  }, [viewDonorId]);

  const request = detail?.request;
  const assignmentsByDonor = useMemo(() => new Map(
    (detail?.assignments || []).map((assignment) => [String(assignment.donor?._id || assignment.donor), assignment]),
  ), [detail]);
  const currentAssignmentFor = (donor) => assignmentsByDonor.get(String(donor._id));
  const isDonorSelectable = (donor) => donor.eligibleForSelection && !donor.alreadyAssigned && !currentAssignmentFor(donor);

  const filteredDonors = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return donors.filter((donor) => {
      if (showSelectedOnly) return selectedIds.includes(donor._id);
      const currentAssignment = assignmentsByDonor.get(String(donor._id));
      const assignedToRequest = donor.alreadyAssigned || Boolean(currentAssignment);
      const matchesSearch = !query || [donor.fullName, donor.mobileNumber]
        .some((value) => String(value || '').toLocaleLowerCase().includes(query));
      const matchesAssignment = !assignmentFilter
        || (assignmentFilter === 'assigned' ? assignedToRequest
          : assignmentFilter === 'unassigned' ? !assignedToRequest
            : donor.activeAssignmentCount > 0);
      const matchesEligibility = !eligibility
        || (eligibility === 'selectable' ? donor.eligibleForSelection : !donor.eligibleForSelection);
      return matchesSearch
        && (!bloodGroup || donor.bloodGroup === bloodGroup)
        && (!district || donor.district === district)
        && (!availability || donor.availabilityStatus === availability)
        && matchesEligibility
        && matchesAssignment;
    });
  }, [donors, search, bloodGroup, district, availability, eligibility, assignmentFilter, assignmentsByDonor, showSelectedOnly, selectedIds]);

  const donorGroups = [1, 2, 3].map((priority) => ({
    priority,
    title: priority === 1
      ? 'Priority 1 · Same District + Compatible Blood Group'
      : priority === 2 ? 'Priority 2 · Same District – Other Donors' : 'Priority 3 · Other District Donors',
    description: priority === 1
      ? 'Recommended preliminary red-cell matches from the request district.'
      : priority === 2
        ? 'Other donors in the district. Compatibility and screening are shown individually; incompatible donors cannot be selected.'
        : 'Compatible donors are listed first. Review each donor’s district and screening status.',
    donors: filteredDonors.filter((donor) => donor.priorityGroup === priority).sort((left, right) => {
      const compatibilityOrder = { Compatible: 0, Unverified: 1, Incompatible: 2 };
      return compatibilityOrder[left.bloodGroupCompatibility] - compatibilityOrder[right.bloodGroupCompatibility]
        || Number(right.availabilityStatus === 'Available') - Number(left.availabilityStatus === 'Available')
        || left.fullName.localeCompare(right.fullName);
    }),
  }));
  const selectedDonors = donors.filter((donor) => selectedIds.includes(donor._id));
  const returnToRequest = () => {
    const expectedPath = `/requests/${requestId}`;
    const returnTo = location.state?.returnTo;
    navigate(returnTo === expectedPath ? returnTo : expectedPath);
  };

  const toggleDonor = (donor) => {
    if (!isDonorSelectable(donor)) return;
    setSelectedIds((current) => current.includes(donor._id)
      ? current.filter((id) => id !== donor._id)
      : [...current, donor._id]);
  };

  const assignSelectedDonors = async () => {
    setBusy(true);
    setConfirmError('');
    try {
      await adminApi.assignDonors(requestId, selectedIds);
      navigate(`/requests/${requestId}`, { replace: true, state: { assignmentSuccess: true } });
    } catch (assignError) {
      setConfirmError(assignError.message);
    } finally {
      setBusy(false);
    }
  };

  const donorProfile = donorDetails?.donor;
  const statusOptions = [
    { value: '', label: 'Any assignment status' },
    { value: 'assigned', label: 'Already assigned to this request' },
    { value: 'unassigned', label: 'Not assigned to this request' },
    { value: 'active', label: 'Has an active assignment' },
  ];

  return <>
    <div className="space-y-5 pb-32">
      <PageHeading
        eyebrow="Blood Requests"
        title="Find Donors"
        description="Review donor matches across all three priority groups and select donors manually."
        actions={<Button variant="secondary" onClick={returnToRequest}><ArrowLeft className="h-4 w-4" />Back to Blood Request</Button>}
      />
      <PageError error={error} />
      {loading ? <LoadingPanel text="Loading blood request and donor matches…" /> : request && <>
        <Panel title="Blood request summary" subtitle="Review the request context before selecting donors.">
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <RequestSummaryItem label="Request ID" value={request.requestCode || request._id} />
            <RequestSummaryItem label="Patient" value={request.patientName} />
            <RequestSummaryItem label="Requester" value={request.requester?.fullName || 'Member'} />
            <RequestSummaryItem label="Blood group" value={request.bloodGroup} />
            <RequestSummaryItem label="District" value={request.district} />
            <RequestSummaryItem label="Hospital" value={request.hospitalName} />
            <div className="rounded-xl border border-stone-200 bg-white px-4 py-3"><p className="text-[10px] font-bold uppercase tracking-[.1em] text-stone-400">Urgency / status</p><div className="mt-2 flex flex-wrap gap-1.5"><Badge>{request.urgency}</Badge><Badge>{request.status}</Badge></div></div>
          </div>
        </Panel>

        <Panel title="Search and filters" subtitle="Search by donor name or consented mobile number. Filters apply to all priority groups.">
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
            <label className="relative block xl:col-span-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input aria-label="Search donor by name or mobile number" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Donor name or mobile number" className="h-10 w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></label>
            <select aria-label="Filter by blood group" value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)} className={inputClassName()}><option value="">All blood groups</option>{[...new Set(donors.map((donor) => donor.bloodGroup))].sort().map((group) => <option key={group}>{group}</option>)}</select>
            <select aria-label="Filter by district" value={district} onChange={(event) => setDistrict(event.target.value)} className={inputClassName()}><option value="">All districts</option>{[...new Set(donors.map((donor) => donor.district))].sort().map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="Filter by availability" value={availability} onChange={(event) => setAvailability(event.target.value)} className={inputClassName()}><option value="">Any availability</option><option>Available</option><option>Not Available</option></select>
            <select aria-label="Filter by screening status" value={eligibility} onChange={(event) => setEligibility(event.target.value)} className={inputClassName()}><option value="">All screening statuses</option><option value="selectable">Initial screening passed</option><option value="not-selectable">Not selectable</option></select>
            <select aria-label="Filter by assigned status" value={assignmentFilter} onChange={(event) => setAssignmentFilter(event.target.value)} className={inputClassName()}>{statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          </div>
          <p className="px-4 pb-4 text-xs text-muted">{filteredDonors.length} donor(s) match the current filters{showSelectedOnly ? ' and selected-only view' : ''}.</p>
        </Panel>

        <div className="space-y-5">
          {donorGroups.map((group) => <section key={group.priority} className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-soft">
            <header className="flex flex-col justify-between gap-2 border-b border-stone-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div><h2 className="text-base font-extrabold text-ink">{group.title}</h2><p className="mt-1 max-w-3xl text-xs leading-5 text-muted">{group.description}</p></div>
              <Badge>{group.donors.length} donor(s)</Badge>
            </header>
            {group.donors.length === 0
              ? <p className="px-5 py-8 text-center text-sm text-muted">No donors match the filters in this priority group.</p>
              : <div className="grid gap-3 p-4 xl:grid-cols-2 xl:gap-4 sm:p-5">
                {group.donors.map((donor) => {
                  const assignment = currentAssignmentFor(donor);
                  const assignedToRequest = donor.alreadyAssigned || Boolean(assignment);
                  const selectable = isDonorSelectable(donor);
                  return <article key={donor._id} className={`rounded-2xl border p-4 transition sm:p-5 ${selectedIds.includes(donor._id) ? 'border-wine-300 bg-wine-50/40 ring-2 ring-wine-100' : 'border-stone-200 bg-white hover:border-stone-300'}`}>
                    <div className="flex items-start gap-3">
                      <input type="checkbox" aria-label={`Select ${donor.fullName}`} checked={selectedIds.includes(donor._id)} disabled={!selectable} onChange={() => toggleDonor(donor)} className="mt-1 h-4 w-4 accent-wine-600 disabled:cursor-not-allowed" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-ink">{donor.fullName}</h3>
                          <Badge>{donor.bloodGroup}</Badge>
                          <Badge>{donor.bloodGroupCompatibility}</Badge>
                          {assignedToRequest && <Badge>{assignment?.status || 'Already assigned'}</Badge>}
                        </div>
                        <div className="mt-3 grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                          <p className="flex items-center gap-1.5 text-stone-700"><MapPin className="h-3.5 w-3.5 text-stone-400" />{donor.district}{donor.cityArea ? ` · ${donor.cityArea}` : ''}</p>
                          <p className="text-stone-700">Availability: <strong>{donor.availabilityStatus}</strong></p>
                          <p className="text-stone-700">Screening: <strong>{donor.eligibilityStatus}</strong></p>
                          <p className="text-stone-700">Active assignments: <strong>{donor.activeAssignmentCount}</strong>{donor.hasConflictingActiveAssignment && !assignedToRequest ? ' · conflicting' : ''}</p>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-100 pt-3 text-xs">
                          <p className="flex items-center gap-1.5 text-stone-700">{donor.mobileNumber ? <><Phone className="h-3.5 w-3.5 text-stone-400" />{donor.mobileNumber}</> : 'Contact number hidden (no sharing consent)'}</p>
                          <p className="text-stone-600">Verified last donation: <strong>{donor.lastDonatedDate ? new Date(donor.lastDonatedDate).toLocaleDateString() : 'No confirmed history'}</strong></p>
                          <p className="text-stone-600">Self-reported last donation: <strong>{donor.selfReportedLastDonationDate ? new Date(donor.selfReportedLastDonationDate).toLocaleDateString() : 'Not provided'}</strong></p>
                        </div>
                        {donor.warnings?.length > 0 && <p className="mt-3 text-[11px] leading-5 text-amber-800">{donor.warnings.join(' · ')}</p>}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          {!selectable && <p className="text-[11px] font-semibold text-muted">{assignedToRequest ? 'Already assigned to this request; duplicate assignment is blocked.' : 'Not selectable under initial screening.'}</p>}
                          <Button size="sm" variant="secondary" onClick={() => setViewDonorId(donor._id)}><Eye className="h-3.5 w-3.5" />View Details</Button>
                        </div>
                      </div>
                    </div>
                  </article>;
                })}
              </div>}
          </section>)}
        </div>
      </>}
    </div>

    {selectedDonors.length > 0 && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 shadow-pop backdrop-blur lg:left-[264px]">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7 lg:px-9">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-ink">{selectedDonors.length} donor(s) selected</p>
          <p className="mt-0.5 truncate text-xs text-muted">{selectedDonors.map((donor) => `${donor.fullName} · ${donor.bloodGroup}`).join('  |  ')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowSelectedOnly((current) => !current)}><Eye className="h-3.5 w-3.5" />{showSelectedOnly ? 'View All' : 'View Selected'}</Button>
          <Button size="sm" variant="secondary" onClick={() => { setSelectedIds([]); setShowSelectedOnly(false); }}>Clear Selection</Button>
          <Button size="sm" disabled={busy} onClick={() => { setConfirmError(''); setConfirmOpen(true); }}>Assign Selected Donors</Button>
        </div>
      </div>
    </div>}

    <ConfirmDialog
      open={confirmOpen}
      onClose={() => setConfirmOpen(false)}
      onConfirm={assignSelectedDonors}
      title="Confirm donor assignment"
      subtitle="The existing backend saves assignments and notifications together."
      description={`Assign ${selectedDonors.length} donor(s) to ${request?.requestCode || requestId}?`}
      recordLabel={`${request?.bloodGroup || ''} · ${request?.district || ''}`}
      warning="Assigned donor details will be visible to the requester immediately, before donor responses."
      confirmLabel="Assign selected donors"
      confirmVariant="primary"
      busy={busy}
      error={confirmError}
    >
      <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-stone-50 p-3 text-xs text-stone-700">{selectedDonors.map((donor) => <li key={donor._id}>{donor.fullName} · {donor.bloodGroup} · {donor.district}</li>)}</ul>
    </ConfirmDialog>

    <Modal open={Boolean(viewDonorId)} onClose={() => setViewDonorId(null)} title={donorProfile ? `${donorProfile.fullName} · ${donorProfile.bloodGroup}` : 'Donor details'} subtitle={donorProfile ? `${donorProfile.district}, ${donorProfile.cityArea}` : 'Additional profile details'}>
      {donorDetailsError && <PageError error={donorDetailsError} />}
      {donorDetailsLoading && <LoadingPanel text="Loading donor details…" />}
      {donorProfile && <div className="space-y-4">
        <Panel title="Profile" contentClassName="px-4 py-2">
          <ReadRow label="Name" value={donorProfile.fullName} />
          <ReadRow label="Blood group" value={donorProfile.bloodGroup} />
          <ReadRow label="Age / gender" value={`${donorProfile.age ? `${donorProfile.age} years` : donorProfile.dateOfBirth ? new Date(donorProfile.dateOfBirth).toLocaleDateString() : '—'} · ${donorProfile.gender || '—'}`} />
          <ReadRow label="Location" value={`${donorProfile.district}, ${donorProfile.cityArea}`} />
          <ReadRow label="Mobile" value={donorProfile.shareConsent ? donorProfile.mobileNumber : 'Contact sharing not consented'} />
          <ReadRow label="Address" value={donorProfile.fullAddress} />
          <ReadRow label="Profile / availability" value={`${donorProfile.profileStatus} · ${donorProfile.availabilityStatus}`} />
          <ReadRow label="Health declaration" value={donorProfile.healthEligibilityDeclaration ? 'Declared' : 'Not declared'} />
        </Panel>
        <Panel title="Donation history" subtitle="Self-reported and confirmed donation dates are distinct." contentClassName="px-4 py-2">
          <ReadRow label="Self-reported last donation" value={donorProfile.selfReportedLastDonationDate ? new Date(donorProfile.selfReportedLastDonationDate).toLocaleDateString() : 'Not provided'} />
          <ReadRow label="Last confirmed donation" value={donorProfile.lastDonatedDate ? new Date(donorProfile.lastDonatedDate).toLocaleDateString() : 'No confirmed history'} />
          <ReadRow label="Confirmed donations" value={donorProfile.completedDonationCount ?? 0} />
        </Panel>
      </div>}
    </Modal>
  </>;
}

function RequestSummaryItem({ label, value }) {
  return <div className="min-w-0 rounded-xl border border-stone-200 bg-white px-4 py-3">
    <p className="text-[10px] font-bold uppercase tracking-[.1em] text-stone-400">{label}</p>
    <p className="mt-1 break-words text-sm font-extrabold text-ink">{value}</p>
  </div>;
}

function RequestDetail({ requestId, onClose, onChanged, onFindDonors, assignmentSuccess }) {
  const [detail, setDetail] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelAssignmentTarget, setCancelAssignmentTarget] = useState(null);
  const [exportBusy, setExportBusy] = useState('');
  const [exportFeedback, setExportFeedback] = useState('');
  const [reason, setReason] = useState('');
  const [reviewReason, setReviewReason] = useState('');

  const load = useCallback(async () => {
    if (!requestId) return;
    setError('');
    try {
      const [requestData, correctionData] = await Promise.all([adminApi.request(requestId), adminApi.corrections('Pending')]);
      setDetail(requestData);
      setCorrections((correctionData || []).filter((item) => String(item.request?._id || item.request) === requestId));
    } catch (e) { setError(e.message); }
  }, [requestId]);
  useEffect(() => {
    setDetail(null);
    setReviewReason('');
    setExportFeedback('');
    load();
  }, [load]);

  const request = detail?.request;
  const safety = detail?.safety;
  const ACTIVE_ASSIGNMENT_STATUSES = ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'];
  const assignmentRows = (detail?.assignments || []).map((assignment) => ({
    ...assignment,
    _donor: assignment.donor,
    donorName: assignment.donor?.fullName || 'Profile unavailable',
    donation: (detail?.donations || []).find((item) => String(item.assignment?._id || item.assignment) === String(assignment._id)),
    _id: assignment._id,
  }));
  const action = async (callback, successMessage) => {
    setBusy(true);
    setError('');
    try { await callback(); await load(); onChanged(); if (successMessage) setReviewReason(successMessage); return true; }
    catch (e) { setError(e.message); return false; }
    finally { setBusy(false); }
  };

  const review = async (decision) => {
    if (decision === 'reject' && !reason.trim()) return setError('A reason is required before rejecting a request.');
    await action(() => adminApi.reviewRequest(requestId, decision, reason), `Request ${decision === 'approve' ? 'approved' : 'rejected'}.`);
    setRejectOpen(false);
    setReason('');
  };

  const reviewCorrection = async (id, decision) => {
    if (!reviewReason.trim()) return setError('Enter a review reason before resolving the correction.');
    await action(() => adminApi.reviewCorrection(id, decision, reviewReason));
    setReviewReason('');
  };

  const confirmCancelRequest = async (cancelReason) => {
    setBusy(true); setDialogError('');
    try {
      await adminApi.cancelRequest(requestId, cancelReason);
      setCancelOpen(false);
      setReviewReason('Request cancelled safely.');
      await load(); onChanged();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmArchiveRequest = async (archiveReason) => {
    setBusy(true); setDialogError('');
    try {
      await adminApi.archiveRequest(requestId, archiveReason);
      setArchiveOpen(false);
      setReviewReason('Request archived.');
      await load(); onChanged();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmDeleteRequest = async (deleteReason) => {
    setBusy(true); setDialogError('');
    try {
      await adminApi.deleteRequest(requestId, { reason: deleteReason });
      setDeleteOpen(false);
      await onChanged();
      onClose();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const confirmCancelAssignment = async (cancelReason) => {
    if (!cancelAssignmentTarget) return;
    setBusy(true); setDialogError('');
    try {
      await adminApi.cancelAssignment(cancelAssignmentTarget._id, cancelReason);
      setCancelAssignmentTarget(null);
      setReviewReason('Assignment cancelled.');
      await load(); onChanged();
    } catch (e) { setDialogError(e.message); }
    finally { setBusy(false); }
  };

  const downloadRequest = async (format) => {
    setExportBusy(format);
    setExportFeedback('');
    try {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const { exportRequests } = await import('../lib/exports.js');
      await exportRequests({
        requests: [request],
        assignments: detail?.assignments || [],
        donations: detail?.donations || [],
        timeline: detail?.timeline || [],
        corrections: detail?.corrections || [],
      }, format, true);
      setExportFeedback(`Request downloaded as ${format.toUpperCase()}.`);
    } catch (exportError) {
      setExportFeedback(`Download failed: ${exportError.message}`);
    } finally {
      setExportBusy('');
    }
  };

  return <><Modal open={Boolean(requestId)} onClose={onClose} title={request ? `Request ${request.requestCode || request._id}` : 'Blood request detail'} subtitle={request ? `${request.patientName} · created ${new Date(request.createdAt).toLocaleString()}` : 'Loading request from server…'} size="max-w-5xl">
    <PageError error={error} />
    {reviewReason && !corrections.length && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{reviewReason}</p>}
    {assignmentSuccess && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">Donors were assigned successfully. Their responses and donation progress are shown below.</p>}
    {!request ? <LoadingPanel /> : <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone-50 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{request.status === 'Searching Donors' ? 'Approved' : request.status}</Badge>
          {request.status === 'Searching Donors' && <span className="text-xs text-muted">Searching Donors</span>}
          {request.isArchived && <Badge>Archived</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadRequest('pdf')}><FileText className="h-3.5 w-3.5" />{exportBusy === 'pdf' ? 'Preparing…' : 'Download PDF'}</Button>
          <Button size="sm" variant="secondary" disabled={Boolean(exportBusy)} onClick={() => downloadRequest('excel')}><FileSpreadsheet className="h-3.5 w-3.5" />{exportBusy === 'excel' ? 'Preparing…' : 'Download Excel'}</Button>
          {safety?.canEdit && <Button size="sm" variant="secondary" disabled={busy} onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5" />Edit request</Button>}
          {safety?.canCancel && <Button size="sm" variant="danger" disabled={busy} onClick={() => { setDialogError(''); setCancelOpen(true); }}><Ban className="h-3.5 w-3.5" />Cancel request</Button>}
          {safety?.canArchive && <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setDialogError(''); setArchiveOpen(true); }}><Archive className="h-3.5 w-3.5" />Archive</Button>}
          {safety?.canHardDelete && <Button size="sm" variant="danger" disabled={busy} onClick={() => { setDialogError(''); setDeleteOpen(true); }}><Trash2 className="h-3.5 w-3.5" />Delete</Button>}
        </div>
      </div>
      {exportFeedback && <p role={exportFeedback.startsWith('Download failed:') ? 'alert' : 'status'} className={`mb-4 rounded-xl px-3 py-2 text-xs font-semibold ${exportFeedback.startsWith('Download failed:') ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>{exportFeedback}</p>}

      <div className="grid gap-2 sm:grid-cols-4"><StatusSummary label="Request status" value={request.status} /><StatusSummary label="Blood group" value={request.bloodGroup} /><StatusSummary label="Confirmed donations" value={safety?.confirmedDonationCount || 0} /><StatusSummary label="Requirement status" value={request.fulfillmentStatus || (request.status === 'Completed' ? 'Fulfilled' : 'Pending')} /></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Request and patient information" contentClassName="space-y-2 p-4">
          <ReadRow label="Patient" value={request.patientName} /><ReadRow label="Requester" value={request.requester?.fullName || 'Member'} /><ReadRow label="Blood group" value={request.bloodGroup} /><ReadRow label="Urgency" value={<Badge>{request.urgency}</Badge>} /><ReadRow label="Hospital" value={request.hospitalName} /><ReadRow label="Address" value={request.hospitalAddress} /><ReadRow label="District / area" value={`${request.district}, ${request.cityArea}`} /><ReadRow label="Required" value={`${new Date(request.requiredDate).toLocaleDateString()} · ${request.requiredTime}`} /><ReadRow label="Contact" value={request.shareConsent ? `${request.contactPersonName} · ${request.contactMobileNumber}` : 'Not consented for sharing'} /><ReadRow label="Relationship" value={request.relationshipToPatient} /><ReadRow label="Additional information" value={request.additionalInformation || '—'} />
          {request.rejectionReason && <ReadRow label="Rejection reason" value={request.rejectionReason} />}
          {request.cancellationReason && <ReadRow label="Cancellation reason" value={request.cancellationReason} />}
          {request.archiveReason && <ReadRow label="Archive reason" value={request.archiveReason} />}
        </Panel>
        <Panel title="Review and donor matching" subtitle="Matching is a manual starting point, not medical clearance." contentClassName="p-4">
          {safety?.canApproveOrReject && <div className="mb-4 flex flex-wrap gap-2"><Button disabled={busy} onClick={() => review('approve')}><Check className="h-4 w-4" />Approve request</Button><Button disabled={busy} variant="danger" onClick={() => setRejectOpen(true)}>Reject with reason</Button></div>}
          {!request.isArchived && ['Searching Donors','Donors Assigned','Coordination'].includes(request.status) && <Button variant="secondary" disabled={busy} onClick={onFindDonors}><Search className="h-4 w-4" />Find Donors</Button>}
          <p className="mt-3 text-[11px] leading-5 text-muted">Review the complete three-priority donor list on the dedicated selection page. Compatibility is preliminary only; final clinical eligibility and crossmatching require qualified medical professionals.</p>
        </Panel>
      </div>
      <Panel className="mt-5" title="Assigned Donors" subtitle={`${assignmentRows.length} assignment(s) · each response is independent`}>
        <DataTable rows={assignmentRows} pageSize={20} columns={[
          { key: 'donorName', label: 'Donor', render: (item) => <span className="text-xs"><strong>{item.donorName}</strong><span className="block text-[10px] text-muted">{item._donor?.bloodGroup} · {item._donor?.district}, {item._donor?.cityArea} · {item._donor?.availabilityStatus || 'Availability unknown'}</span></span> },
          { key: 'contact', label: 'Contact', render: (item) => item._donor?.mobileNumber ? <a href={`tel:${item._donor.mobileNumber}`} className="text-xs font-semibold text-wine-700 underline">{item._donor.mobileNumber}</a> : <span className="text-[11px] text-muted">Not consented</span> },
          { key: 'status', label: 'Response status', render: (item) => <Badge>{item.status}</Badge> },
          { key: 'assignmentDate', label: 'Assigned', render: (item) => new Date(item.assignmentDate || item.createdAt).toLocaleString() },
          { key: 'proposedArrivalDateTime', label: 'Proposed / agreed', render: (item) => item.agreedArrivalDateTime ? `Agreed ${new Date(item.agreedArrivalDateTime).toLocaleString()}` : item.proposedArrivalDateTime ? new Date(item.proposedArrivalDateTime).toLocaleString() : '—' },
          { key: 'donationStatus', label: 'Donation', render: (item) => <span className="text-xs"><Badge>{item.donationStatus || 'None'}</Badge><span className="mt-1 block text-[10px] text-muted">{item.donation ? `Confirmed ${new Date(item.donation.actualDonationDate).toLocaleDateString()}` : 'No confirmed donation'}</span></span> },
          { key: 'notes', label: 'Donation / no-show notes', render: (item) => item.donation?.notes || item.noShowReport || '—' },
          { key: 'actions', label: 'Actions', render: (item) => ACTIVE_ASSIGNMENT_STATUSES.includes(item.status)
            ? <ActionIconButton label="Cancel active assignment" tone="danger" onClick={() => { setDialogError(''); setCancelAssignmentTarget(item); }}><XCircle className="h-4 w-4" /></ActionIconButton>
            : <span className="text-[11px] text-muted">—</span> },
        ]} emptyMessage="No donors have been assigned." />
      </Panel>
      <Panel className="mt-5" title="Donation and requirement status" subtitle="Request completion requires the requester to confirm that their need has been fulfilled.">
        <div className="p-4"><div className="mb-3 text-sm font-bold">{safety?.confirmedDonationCount || 0} confirmed donation(s) · requirement {request.fulfillmentStatus || (request.status === 'Completed' ? 'Fulfilled' : 'Pending')}</div>
          {(detail.donations || []).filter((item) => item.confirmationStatus === 'Confirmed').map((donation) => <div key={donation._id} className="mt-3 flex flex-wrap justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs"><span>{donation.donor?.fullName || 'Donor'}</span><span>{new Date(donation.actualDonationDate).toLocaleDateString()}</span></div>)}
        </div>
      </Panel>
      {corrections.length > 0 && <Panel className="mt-5" title="Donation correction requests" subtitle="Original confirmations are retained in the audit history.">
        {corrections.map((correction) => <div key={correction._id} className="border-b border-stone-100 p-4 last:border-0"><p className="text-xs font-bold">{correction.requester?.fullName} · {correction.requesterReason}</p><p className="mt-1 text-[10px] text-muted">Requested date: {correction.requestedDate ? new Date(correction.requestedDate).toLocaleDateString() : 'not available'}</p><Field label="Admin review reason" className="mt-3"><input value={reviewReason} onChange={(event) => setReviewReason(event.target.value)} className={inputClassName()} /></Field><div className="mt-2 flex gap-2"><Button size="sm" disabled={busy} onClick={() => reviewCorrection(correction._id, 'approve')}>Approve correction</Button><Button size="sm" variant="danger" disabled={busy} onClick={() => reviewCorrection(correction._id, 'reject')}>Reject correction</Button></div></div>)}
      </Panel>}
      <Panel className="mt-5" title="Request history" subtitle="Recorded backend audit events">{(detail.timeline || []).length ? detail.timeline.map((event) => <div key={event._id} className="border-b border-stone-100 px-4 py-3 last:border-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold">{event.action} · {event.actor?.fullName || 'Admin'}</p><p className="text-[10px] text-muted">{new Date(event.createdAt).toLocaleString()}</p></div>{event.details?.reason && <p className="mt-1 text-[11px] text-muted">Reason: {event.details.reason}</p>}{event.details?.changes && <p className="mt-1 text-[11px] text-muted">Updated fields: {Object.keys(event.details.changes).join(', ')}</p>}</div>) : <EmptyState icon={Clock3} title="No audit events recorded yet" />}</Panel>
    </>}

    <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject request" subtitle="The requester will receive the decision and reason.">
      <form onSubmit={(event) => { event.preventDefault(); review('reject'); }}><Field label="Mandatory reason"><textarea value={reason} onChange={(event) => setReason(event.target.value)} rows="4" required minLength={4} maxLength={1000} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm" /></Field><div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={() => setRejectOpen(false)}>Back</Button><Button type="submit" variant="danger" disabled={busy || reason.trim().length < 4}>Reject request</Button></div></form>
    </Modal>

    <RequestEditModal
      request={request}
      safety={safety}
      open={editOpen}
      onClose={() => setEditOpen(false)}
      onSaved={async (msg) => { setReviewReason(msg); await load(); await onChanged(); }}
    />

    <ConfirmDialog
      open={cancelOpen}
      onClose={() => setCancelOpen(false)}
      onConfirm={confirmCancelRequest}
      title="Cancel blood request"
      subtitle="Cancels active assignments while keeping confirmed donations intact."
      recordLabel={request ? `${request.requestCode || request._id} · ${request.patientName}` : ''}
      confirmLabel="Cancel request"
      confirmVariant="danger"
      requireReason
      reasonLabel="Mandatory cancellation reason"
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={archiveOpen}
      onClose={() => setArchiveOpen(false)}
      onConfirm={confirmArchiveRequest}
      title="Archive blood request"
      subtitle="Preserves donations, assignments, and audit logs."
      recordLabel={request ? `${request.requestCode || request._id} · ${request.patientName}` : ''}
      confirmLabel="Archive request"
      confirmVariant="primary"
      requireReason
      reasonLabel="Archive reason"
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={deleteOpen}
      onClose={() => setDeleteOpen(false)}
      onConfirm={confirmDeleteRequest}
      title="Delete blood request"
      subtitle="Only uncoordinated requests with no assignments or donations can be deleted."
      recordLabel={request ? `${request.requestCode || request._id} · ${request.patientName}` : ''}
      confirmLabel="Delete request"
      confirmVariant="danger"
      showReason
      reasonLabel="Deletion reason"
      busy={busy}
      error={dialogError}
    />

    <ConfirmDialog
      open={Boolean(cancelAssignmentTarget)}
      onClose={() => setCancelAssignmentTarget(null)}
      onConfirm={confirmCancelAssignment}
      title="Cancel donor assignment"
      subtitle="Notifies the donor and requester and records an audit event."
      recordLabel={cancelAssignmentTarget ? `${cancelAssignmentTarget.donorName} · ${cancelAssignmentTarget.status}` : ''}
      confirmLabel="Cancel assignment"
      confirmVariant="danger"
      requireReason
      reasonLabel="Cancellation reason"
      busy={busy}
      error={dialogError}
    />
  </Modal>
  </>;
}

function ReadRow({ label, value }) {
  return <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-2 text-xs last:border-0"><span className="shrink-0 text-muted">{label}</span><span className="text-right font-semibold text-ink">{value || '—'}</span></div>;
}

function notificationTarget(item) {
  if (item.request?._id || item.request) return `/requests/${item.request?._id || item.request}`;
  if (item.donor?._id || item.donor) return `/donors?donor=${item.donor?._id || item.donor}`;
  return '/notifications';
}

export function NotificationsPage() {
  const [filter, setFilter] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      const result = await adminApi.notifications({ limit: 100 });
      setData(result);
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const categories = ['Requests', 'Donors', 'Assignments', 'Donations', 'System'];
  const notifications = (data?.notifications || []).filter((item) => !filter || item.category === filter);
  const markRead = async (id) => {
    try { await adminApi.markNotificationRead(id); await load(); }
    catch (e) { setError(e.message); }
  };
  const markAll = async () => {
    try { await adminApi.markAllNotificationsRead(); await load(); }
    catch (e) { setError(e.message); }
  };
  return <>
    <PageHeading eyebrow="Backend inbox" title="Notifications" description="Persistent alerts for requests, donors, assignments, donations and corrections." actions={<Button variant="secondary" disabled={!data?.unread} onClick={markAll}>Mark all read ({data?.unread || 0})</Button>} />
    <PageError error={error} retry={load} />
    <Panel>
      <div className="flex flex-wrap gap-2 border-b border-stone-100 p-4"><Button size="sm" variant={!filter ? 'primary' : 'secondary'} onClick={() => setFilter('')}>All</Button>{categories.map((category) => <Button key={category} size="sm" variant={filter === category ? 'primary' : 'secondary'} onClick={() => setFilter(category)}>{category}</Button>)}</div>
      {!data && !error ? <LoadingPanel /> : notifications.length ? <div className="divide-y divide-stone-100">{notifications.map((item) => <article key={item._id} className={`flex flex-wrap items-start gap-3 p-4 sm:p-5 ${item.readAt ? '' : 'bg-rose-50/40'}`}><Bell className="mt-1 h-4 w-4 shrink-0 text-wine-600" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><strong className="text-xs">{item.title}</strong><Badge>{item.category}</Badge>{!item.readAt && <Badge>Unread</Badge>}</div><p className="mt-1 text-xs leading-5 text-muted">{item.message}</p><time className="mt-2 block text-[10px] text-stone-400">{new Date(item.createdAt).toLocaleString()}</time><Link to={notificationTarget(item)} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-wine-700">Open related record <ArrowRight className="h-3 w-3" /></Link></div>{!item.readAt && <Button size="sm" variant="secondary" onClick={() => markRead(item._id)}>Mark read</Button>}</article>)}</div> : <EmptyState icon={Bell} title="No notifications" description="Notifications will appear here when the backend records a workflow update." />}
    </Panel>
  </>;
}

export function SettingsPage() {
  const { admin, refreshAdmin, signOut } = useAdminAuth();
  const [profile, setProfile] = useState({ fullName: admin?.fullName || '', username: admin?.username || '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await adminApi.updateSettings(profile);
      await refreshAdmin();
      setNotice('Administrator profile updated.');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const changePassword = async (event) => {
    event.preventDefault();
    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.');
      setNotice('');
      return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      await adminApi.changePassword(password);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setNotice('Password changed. Sign in again with your new password.');
      signOut();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  return <>
    <PageHeading eyebrow="Administrator account" title="Settings" description="Manage your account securely. Admin accounts cannot be registered through the public UI." />
    <PageError error={error} />
    {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Admin profile" subtitle="Changes are stored on the backend user account." contentClassName="p-5">
        <form onSubmit={saveProfile} className="space-y-4"><Field label="Full name"><input className={inputClassName()} value={profile.fullName} onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))} required minLength={2} maxLength={100} /></Field><Field label="Username"><input className={inputClassName()} value={profile.username} onChange={(event) => setProfile((current) => ({ ...current, username: event.target.value }))} required minLength={3} maxLength={40} /></Field><Button type="submit" disabled={busy}>Save profile</Button></form>
      </Panel>
      <Panel title="Change password" subtitle="Current password is verified by the server; new password is hashed before persistence." contentClassName="p-5">
        <form onSubmit={changePassword} className="space-y-4"><Field label="Current password"><input type="password" autoComplete="current-password" className={inputClassName()} value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} required /></Field><Field label="New password"><input type="password" autoComplete="new-password" className={inputClassName()} value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} required minLength={6} maxLength={128} /></Field><Field label="Confirm new password"><input type="password" autoComplete="new-password" className={inputClassName()} value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} required minLength={6} maxLength={128} /></Field><p className="text-[11px] text-muted">Use 6–128 characters and confirm the same password. Passwords are hashed before they are stored.</p><Button type="submit" disabled={busy}>Change password</Button></form>
      </Panel>
    </div>
    <Panel className="mt-5" title="Workflow boundaries" contentClassName="p-5"><p className="text-xs leading-5 text-muted">Donor matching is only a starting filter; medical compatibility and eligibility are determined by qualified professionals. An accepted assignment is not a donation. Only requester-confirmed donations count toward fulfillment and donor history.</p></Panel>
  </>;
}
