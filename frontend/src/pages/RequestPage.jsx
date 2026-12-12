import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, HeartPulse, Send, UserRound } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import PrimaryButton from '../components/PrimaryButton.jsx';
import {
  cancelRequestWithReason,
  confirmDonation,
  confirmRequestFulfillment,
  createRequest,
  getMyRequests,
  getRequest,
  reportDonorNoShow,
  requestDonationCorrection,
  respondAsRequester,
} from '../lib/userService.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMPTY = {
  patientName: '',
  bloodGroup: '',
  requiredDate: '',
  requiredTime: '',
  urgency: 'Normal',
  hospitalName: '',
  hospitalAddress: '',
  district: '',
  cityArea: '',
  contactPersonName: '',
  contactMobileNumber: '',
  relationshipToPatient: '',
  additionalInformation: '',
  shareConsent: false,
  privacyAcknowledgement: false,
};

const inputClass =
  'mt-2 h-12 w-full rounded-2xl border border-warm-200 bg-white px-4 text-[15px] text-warm-900 outline-none transition focus:border-jci/60 focus:ring-2 focus:ring-jci/10';
const labelClass = 'text-sm font-semibold text-warm-700';

export default function RequestPage() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedRequestId = searchParams.get('requestId');

  const loadRequests = async () => {
    try {
      setRequests(await getMyRequests());
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not load your requests.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequests(); }, []);

  useEffect(() => {
    let active = true;
    if (!selectedRequestId) {
      setDetail(null);
      setDetailError('');
      return undefined;
    }
    const refresh = () => {
      getRequest(selectedRequestId)
        .then((result) => active && setDetail(result))
        .catch((error) => active && setDetailError(error.response?.data?.message || 'Could not load request details.'));
      getMyRequests()
        .then((result) => active && setRequests(result))
        .catch((error) => active && setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not refresh your requests.' }));
    };
    setDetailError('');
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selectedRequestId]);

  const refreshDetail = async () => {
    if (!selectedRequestId) return;
    setDetail(await getRequest(selectedRequestId));
    await loadRequests();
  };

  const setField = (event) => {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    const requiredText = ['patientName', 'hospitalName', 'hospitalAddress', 'district', 'cityArea', 'contactPersonName', 'relationshipToPatient'];
    requiredText.forEach((name) => { if (!values[name].trim()) next[name] = 'This field is required'; });
    if (!values.bloodGroup) next.bloodGroup = 'Select the required blood group';
    if (!values.requiredDate) next.requiredDate = 'Select a required date';
    else if (values.requiredDate < new Date().toISOString().slice(0, 10)) next.requiredDate = 'Required date cannot be in the past';
    if (!values.requiredTime) next.requiredTime = 'Select a required time';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(values.requiredTime)) next.requiredTime = 'Enter a valid time';
    if (!/^[0-9+\-\s]{7,15}$/.test(values.contactMobileNumber)) next.contactMobileNumber = 'Enter a valid mobile number';
    if (!values.shareConsent) next.shareConsent = 'Consent is required';
    if (!values.privacyAcknowledgement) next.privacyAcknowledgement = 'Privacy acknowledgement is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setMessage(null);
    try {
      await createRequest(values);
      setValues(EMPTY);
      setMessage({ tone: 'success', text: 'Your blood request was submitted successfully.' });
      await loadRequests();
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not submit your blood request.' });
    } finally {
      setSaving(false);
    }
  };

  const onCancel = async (id, reason) => {
    if (!reason.trim()) {
      setDetailError('A cancellation reason is required.');
      return;
    }
    setSaving(true);
    setDetailError('');
    try {
      await cancelRequestWithReason(id, reason);
      await refreshDetail();
    } catch (error) {
      setDetailError(error.response?.data?.message || 'Could not cancel the request.');
    } finally {
      setSaving(false);
    }
  };

  const runAssignmentAction = async (action, successText) => {
    setSaving(true);
    setDetailError('');
    try {
      await action();
      await refreshDetail();
      setMessage({ tone: 'success', text: successText });
    } catch (error) {
      setDetailError(error.response?.data?.message || 'Could not update this assignment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-jci-soft text-jci-deep"><HeartPulse className="h-5 w-5" /></span>
        <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-jci-deep">Blood request</p><h1 className="mt-1 text-3xl font-bold text-blood-900">Request blood</h1></div>
      </div>
      {message && <div className="mt-5"><Alert tone={message.tone}>{message.text}</Alert></div>}

      <form noValidate onSubmit={onSubmit} className="mt-6 rounded-3xl bg-white/90 p-5 shadow-pill ring-1 ring-blood-100 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          {[
            ['patientName', 'Patient name', 'text'],
            ['requiredDate', 'Required date', 'date'],
            ['requiredTime', 'Required time', 'time'],
            ['hospitalName', 'Hospital name', 'text'],
            ['hospitalAddress', 'Hospital address', 'text'],
            ['district', 'District', 'text'],
            ['cityArea', 'City / Area', 'text'],
            ['contactPersonName', 'Contact person name', 'text'],
            ['contactMobileNumber', 'Contact mobile number', 'tel'],
            ['relationshipToPatient', 'Relationship to patient', 'text'],
          ].map(([name, label, type]) => (
            <div key={name}>
              <label className={labelClass}>{label}</label>
              <input
                type={type}
                name={name}
                min={name === 'requiredDate' ? new Date().toISOString().slice(0, 10) : undefined}
                value={values[name]}
                onChange={setField}
                className={inputClass}
              />
              {errors[name] && <p className="mt-1 text-xs text-blood-600">{errors[name]}</p>}
            </div>
          ))}
          <div><label className={labelClass}>Required blood group</label><select name="bloodGroup" value={values.bloodGroup} onChange={setField} className={inputClass}><option value="">Select blood group</option>{BLOOD_GROUPS.map((v) => <option key={v}>{v}</option>)}</select>{errors.bloodGroup && <p className="mt-1 text-xs text-blood-600">{errors.bloodGroup}</p>}</div>
          <div><label className={labelClass}>Urgency</label><select name="urgency" value={values.urgency} onChange={setField} className={inputClass}>{['Normal', 'Urgent', 'Emergency'].map((v) => <option key={v}>{v}</option>)}</select></div>
          <div className="sm:col-span-2"><label className={labelClass}>Reason / additional information (optional)</label><textarea name="additionalInformation" value={values.additionalInformation} onChange={setField} rows="3" className={`${inputClass} h-auto py-3`} /></div>
        </div>
        <div className="mt-6 space-y-3 border-t border-warm-100 pt-5">
          {[
            ['shareConsent', 'I consent to sharing the necessary request and contact details with assigned donors.'],
            ['privacyAcknowledgement', 'I acknowledge how JCI Blood Connect will use and protect this information.'],
          ].map(([name, text]) => (
            <label key={name} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-warm-700"><input type="checkbox" name={name} checked={values[name]} onChange={setField} className="mt-1 h-4 w-4 accent-blood-700" /><span>{text}</span></label>
          ))}
          {errors.shareConsent && <p className="text-xs text-blood-600">{errors.shareConsent}</p>}
          {errors.privacyAcknowledgement && <p className="text-xs text-blood-600">{errors.privacyAcknowledgement}</p>}
        </div>
        <PrimaryButton type="submit" loading={saving} className="mt-6"><Send className="h-4 w-4" />Submit request</PrimaryButton>
      </form>

      <div className="mt-8">
        <h2 className="text-xl font-bold text-blood-900">My requests</h2>
        {loading ? <p className="mt-3 text-sm text-warm-600">Loading requests…</p> : requests.length === 0 ? <p className="mt-3 rounded-2xl bg-white p-5 text-sm text-warm-600 ring-1 ring-blood-100">No blood requests yet.</p> : (
          <div className="mt-3 grid gap-3">
            {requests.map((request) => (
              <article key={request._id} className="rounded-2xl bg-white p-5 ring-1 ring-blood-100">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="font-bold text-warm-900">{request.requestCode || request.patientName} · {request.patientName} · {request.bloodGroup}</p><p className="mt-1 text-sm text-warm-600">{request.hospitalName} · {request.requiredDate?.slice(0, 10)} at {request.requiredTime}</p><p className="mt-2 text-xs font-semibold text-blood-700">{request.status} · {request.urgency}</p><p className="mt-1 text-xs text-warm-600">{request.confirmedDonationCount || 0} confirmed donation(s)</p></div>
                  <button type="button" onClick={() => setSearchParams((current) => { const next = new URLSearchParams(current); if (selectedRequestId === request._id) next.delete('requestId'); else next.set('requestId', request._id); return next; })} className="rounded-full bg-blood-50 px-4 py-2 text-sm font-semibold text-blood-700 hover:bg-blood-100">{selectedRequestId === request._id ? 'Hide details' : 'View progress'}</button>
                </div>
                {selectedRequestId === request._id && detail?.request?._id === request._id && <RequestProgress
                  detail={detail}
                  saving={saving}
                  error={detailError}
                  onDonation={(assignmentId, payload) => runAssignmentAction(() => confirmDonation(assignmentId, payload), 'Donation confirmation saved.')}
                  onNoShow={(assignmentId, reason) => runAssignmentAction(() => reportDonorNoShow(assignmentId, reason), 'No-show report sent to Admin.')}
                  onRequesterResponse={(assignmentId, response) => runAssignmentAction(() => respondAsRequester(assignmentId, { response }), 'Your response was saved.')}
                  onCorrection={(donationId, payload) => runAssignmentAction(() => requestDonationCorrection(donationId, payload), 'Correction request sent to Admin.')}
                  onFulfillment={(fulfilled) => runAssignmentAction(() => confirmRequestFulfillment(request._id, fulfilled), fulfilled ? 'Your request was marked fulfilled.' : 'Your request remains active for further donor coordination.')}
                  onCancel={(reason) => onCancel(request._id, reason)}
                />}
              </article>
            ))}
          </div>
        )}
        {selectedRequestId && detailError && <div className="mt-3"><Alert tone="error">{detailError}</Alert></div>}
      </div>
    </section>
  );
}

function RequestProgress({ detail, saving, error, onDonation, onNoShow, onRequesterResponse, onCorrection, onFulfillment, onCancel }) {
  const { request, assignments = [], donations = [] } = detail;
  const closed = ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'].includes(request.status);
  const confirmedDonations = donations.filter((item) => item.confirmationStatus === 'Confirmed');
  const [cancelReason, setCancelReason] = useState('');
  return <div className="mt-5 border-t border-blood-100 pt-4">
    <h3 className="font-bold text-warm-900">Request progress</h3>
    <p className="mt-2 text-sm text-warm-600">Status: <strong>{request.status}</strong> · {confirmedDonations.length} confirmed donation(s)</p>
    {error && <div className="mt-3"><Alert tone="error">{error}</Alert></div>}

    {request.fulfillmentStatus === 'Pending' && confirmedDonations.length > 0 && !closed && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <p className="text-sm font-bold text-emerald-950">Has your blood requirement been fulfilled?</p>
      <p className="mt-1 text-xs text-emerald-900">Only confirm this after considering the actual donation and your current need.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={saving} onClick={() => onFulfillment(true)} className="rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Yes, mark request fulfilled</button>
        <button type="button" disabled={saving} onClick={() => onFulfillment(false)} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-300 disabled:opacity-50">No, I still need donors</button>
      </div>
    </div>}
    {request.fulfillmentStatus === 'Not Fulfilled' && !closed && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">You confirmed that more donors are still needed. This request remains active for further coordination.</p>}

    <div className="mt-5">
      <h4 className="text-sm font-bold text-warm-900">Assigned Donors</h4>
      {assignments.length > 0 && <p role="status" className="mt-2 rounded-xl bg-jci-soft px-3 py-2 text-xs font-semibold text-jci-deep">Donors have been assigned to your blood request. Open your request to view the assigned donor details.</p>}
      {assignments.length === 0 ? <p className="mt-2 text-sm text-warm-600">No donors have been assigned yet.</p> : <div className="mt-3 space-y-3">{assignments.map((assignment) => {
        const donation = donations.find((item) => String(item.assignment) === String(assignment._id) || String(item.assignment?._id) === String(assignment._id));
        const accepted = ['Accepted', 'Alternative Accepted', 'Donation Pending'].includes(assignment.status);
        return <article key={assignment._id} className="rounded-2xl bg-blood-50/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-semibold text-warm-900"><UserRound className="mr-1 inline h-4 w-4" />{assignment.donor?.fullName || 'Assigned donor'} · {assignment.donor?.bloodGroup || ''}</p><p className="mt-1 text-xs text-warm-600">{assignment.donor?.district}{assignment.donor?.cityArea ? ` · ${assignment.donor.cityArea}` : ''}{assignment.donor?.availabilityStatus ? ` · ${assignment.donor.availabilityStatus}` : ''}</p><p className="mt-1 text-xs text-warm-600">Assignment status: <strong>{assignment.status}</strong> · Assigned {assignment.assignmentDate ? new Date(assignment.assignmentDate).toLocaleString() : 'date unavailable'}{assignment.proposedArrivalDateTime ? ` · Proposed ${new Date(assignment.proposedArrivalDateTime).toLocaleString()}` : ''}{assignment.agreedArrivalDateTime ? ` · Agreed ${new Date(assignment.agreedArrivalDateTime).toLocaleString()}` : ''}</p>{assignment.donor?.mobileNumber && <a className="mt-1 inline-block text-xs font-semibold text-blood-700 underline" href={`tel:${assignment.donor.mobileNumber}`}>Call donor: {assignment.donor.mobileNumber}</a>}</div>{assignment.donationStatus && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-warm-700">{assignment.donationStatus}</span>}</div>
          {assignment.status === 'Alternative Proposed' && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={() => onRequesterResponse(assignment._id, 'accept_alternative')} className="rounded-full bg-blood-700 px-4 py-2 text-xs font-semibold text-white">Accept proposed time</button><button type="button" disabled={saving} onClick={() => onRequesterResponse(assignment._id, 'decline_alternative')} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-blood-700 ring-1 ring-blood-200">Decline proposed time</button></div>}
          {donation && <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900"><p className="font-semibold">Actual donation confirmed on {new Date(donation.actualDonationDate).toLocaleDateString()}</p>{donation.notes && <p className="mt-1">{donation.notes}</p>}<DonationCorrectionForm donation={donation} saving={saving} onSubmit={onCorrection} /></div>}
          {!donation && accepted && !closed && <DonationConfirmationForm assignment={assignment} saving={saving} onSubmit={onDonation} />}
          {donorAcceptedStatuses.includes(assignment.status) && <NoShowForm assignment={assignment} saving={saving} onSubmit={onNoShow} />}
        </article>;
      })}</div>}
    </div>

    {!closed && <div className="mt-5 rounded-xl border border-stone-200 p-3"><p className="text-xs font-bold">Cancel this request</p><p className="mt-1 text-[11px] text-muted">A reason is required. Any confirmed donation history remains preserved.</p><div className="mt-2 flex flex-wrap gap-2"><input aria-label="Cancellation reason" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Reason for cancellation" className="min-w-[220px] flex-1 rounded-xl border border-stone-200 px-3 py-2 text-xs" /><button type="button" disabled={saving || !cancelReason.trim()} onClick={() => onCancel(cancelReason)} className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Cancel request</button></div></div>}
    {request.rejectionReason && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-800">Admin decision reason: {request.rejectionReason}</p>}
    {request.cancellationReason && <p className="mt-3 rounded-xl bg-stone-100 p-3 text-xs text-stone-700">Cancellation reason: {request.cancellationReason}</p>}
  </div>;
}

const donorAcceptedStatuses = ['Accepted', 'Alternative Accepted'];

function DonationConfirmationForm({ assignment, saving, onSubmit }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const submit = (event) => {
    event.preventDefault();
    onSubmit(assignment._id, { actualDonationDate: date, notes });
  };
  return <form onSubmit={submit} className="mt-3 rounded-xl border border-emerald-200 bg-white p-3">
    <p className="text-xs font-bold text-emerald-900">Confirm actual donation only after it happened</p>
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <label className="text-[11px] font-semibold text-warm-700">Donation date<input type="date" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-stone-200 px-2 text-xs" required /></label>
      <label className="text-[11px] font-semibold text-warm-700">Optional notes<input value={notes} onChange={(event) => setNotes(event.target.value)} maxLength="1000" className="mt-1 h-9 w-full rounded-lg border border-stone-200 px-2 text-xs" /></label>
    </div>
    <button type="submit" disabled={saving} className="mt-3 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />Confirm donation</button>
  </form>;
}

function NoShowForm({ assignment, saving, onSubmit }) {
  const [reason, setReason] = useState('');
  if (assignment.noShowReportedAt) return <p className="mt-2 text-xs text-orange-800">No-show reported. Admin has been notified; the request remains active.</p>;
  return <form onSubmit={(event) => { event.preventDefault(); if (reason.trim()) onSubmit(assignment._id, reason); }} className="mt-3 flex flex-wrap gap-2">
    <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Report reason (required)" maxLength="1000" className="min-w-[200px] flex-1 rounded-lg border border-stone-200 px-3 py-2 text-xs" />
    <button type="submit" disabled={saving || !reason.trim()} className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800 disabled:opacity-50">Report donor did not arrive</button>
  </form>;
}

function DonationCorrectionForm({ donation, saving, onSubmit }) {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const submit = (event) => {
    event.preventDefault();
    onSubmit(donation._id, { reason, actualDonationDate: date });
  };
  return <details className="mt-2"><summary className="cursor-pointer font-semibold">Request a donation-date correction</summary><form onSubmit={submit} className="mt-2 grid gap-2 sm:grid-cols-2"><input type="date" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => setDate(event.target.value)} className="rounded-lg border border-stone-200 px-2 py-2 text-xs" required /><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason (required)" maxLength="1000" className="rounded-lg border border-stone-200 px-2 py-2 text-xs" required /><button type="submit" disabled={saving || !reason.trim() || !date} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold ring-1 ring-stone-200 disabled:opacity-50 sm:col-span-2">Send correction request for Admin review</button></form></details>;
}
