import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Clock3, UserRound } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import PrimaryButton from '../components/PrimaryButton.jsx';
import useAuth from '../hooks/useAuth.js';
import {
  getDonations,
  getDonor,
  getDonorAssignments,
  getMyRequests,
  getProfile,
  getRequest,
  respondAsRequester,
  respondToAssignment,
  updateProfile,
} from '../lib/userService.js';

export default function ActivityPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({ fullName: user?.fullName || '', username: user?.username || '' });
  const [assignments, setAssignments] = useState([]);
  const [donations, setDonations] = useState([]);
  const [donorProfile, setDonorProfile] = useState(null);
  const [requestAssignments, setRequestAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getProfile(), getDonorAssignments(), getDonations(), getMyRequests(), getDonor()])
      .then(async ([nextProfile, nextAssignments, nextDonations, requests, nextDonor]) => {
        if (!active) return;
        setProfile(nextProfile);
        setAssignments(nextAssignments || []);
        setDonations(nextDonations || []);
        setDonorProfile(nextDonor);
        const details = await Promise.all(
          (requests || []).map(async (request) => {
            try {
              return await getRequest(request._id);
            } catch {
              return null;
            }
          }),
        );
        if (!active) return;
        setRequestAssignments(details.filter(Boolean).flatMap((detail) =>
          (detail.assignments || []).map((assignment) => ({
            ...assignment,
            request: detail.request,
          })),
        ));
      })
      .catch((error) => setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not load your activity.' }))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const result = await updateProfile(profile);
      setProfile(result.user);
      setMessage({ tone: 'success', text: 'Your profile was updated.' });
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not update your profile.' });
    } finally {
      setSaving(false);
    }
  };

  const donorResponse = async (id, payload) => {
    setSaving(true);
    setMessage(null);
    try {
      await respondToAssignment(id, payload);
      setAssignments(await getDonorAssignments());
      setMessage({ tone: 'success', text: 'Your assignment response was saved.' });
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not update the assignment.' });
    } finally {
      setSaving(false);
    }
  };

  const requesterResponse = async (id, response) => {
    setSaving(true);
    setMessage(null);
    try {
      await respondAsRequester(id, { response });
      const requests = await getMyRequests();
      const details = await Promise.all(requests.map((request) => getRequest(request._id)));
      setRequestAssignments(details.flatMap((detail) => (detail.assignments || []).map((assignment) => ({ ...assignment, request: detail.request }))));
      setMessage({ tone: 'success', text: 'Your response was saved.' });
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not update the assignment.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="rounded-3xl bg-white/70 p-8 text-warm-600 ring-1 ring-blood-100">Loading your activity…</div>;

  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-jci-deep">Account</p>
      <h1 className="mt-1 text-3xl font-bold text-blood-900">My activity</h1>
      {message && <div className="mt-5"><Alert tone={message.tone}>{message.text}</Alert></div>}

      <div className="mt-6 grid gap-5 lg:grid-cols-[0.7fr_1.3fr]">
        <form onSubmit={saveProfile} className="h-fit rounded-3xl bg-white p-5 ring-1 ring-blood-100">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood-50 text-blood-700"><UserRound className="h-5 w-5" /></span><h2 className="font-bold text-warm-900">My profile</h2></div>
          <label className="mt-5 block text-sm font-semibold text-warm-700">Full name<input name="fullName" value={profile.fullName || ''} onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))} className="mt-2 h-12 w-full rounded-2xl border border-warm-200 px-4 text-[15px]" /></label>
          <label className="mt-4 block text-sm font-semibold text-warm-700">Username<input name="username" value={profile.username || ''} onChange={(event) => setProfile((current) => ({ ...current, username: event.target.value }))} className="mt-2 h-12 w-full rounded-2xl border border-warm-200 px-4 text-[15px]" /></label>
          <PrimaryButton type="submit" loading={saving} look="outline" className="mt-5 w-full">Save profile</PrimaryButton>
        </form>

        <div className="space-y-5">
          <div className="rounded-3xl bg-white p-5 ring-1 ring-blood-100">
            <div className="flex items-center gap-3"><Clock3 className="h-5 w-5 text-blood-700" /><h2 className="font-bold text-warm-900">My assignments</h2></div>
            {donorProfile && <p className="mt-3 rounded-xl bg-blood-50 px-3 py-2 text-xs text-warm-700">Last confirmed donation: {donorProfile.lastConfirmedDonationDate ? new Date(donorProfile.lastConfirmedDonationDate).toLocaleDateString() : 'No confirmed donations'}{donorProfile.daysSinceLastDonation !== null && donorProfile.daysSinceLastDonation !== undefined ? ` · ${donorProfile.daysSinceLastDonation} day(s) ago` : ''}{donorProfile.lastDonationDate ? ` · Self-reported last donated: ${new Date(donorProfile.lastDonationDate).toLocaleDateString()}` : ''}. Eligibility is determined by qualified professionals.</p>}
            {assignments.length === 0 ? <p className="mt-4 text-sm text-warm-600">No donor assignments yet.</p> : <div className="mt-4 space-y-3">{assignments.map((assignment) => (
              <article key={assignment._id} className="rounded-2xl bg-blood-50/60 p-4">
                <p className="font-semibold text-warm-900">{assignment.bloodRequest?.patientName || 'Blood request'} · {assignment.status}</p>
                {assignment.bloodRequest?.requestCode && <p className="mt-1 text-xs text-warm-600">{assignment.bloodRequest.requestCode}</p>}
                {assignment.proposedArrivalDateTime && <p className="mt-1 flex items-center gap-2 text-sm text-warm-600"><CalendarClock className="h-4 w-4" />Proposed: {new Date(assignment.proposedArrivalDateTime).toLocaleString()}</p>}
                {assignment.bloodRequest?.contactPersonName && assignment.bloodRequest?.contactMobileNumber && <a className="mt-2 inline-block text-sm font-semibold text-blood-700 underline" href={`tel:${assignment.bloodRequest.contactMobileNumber}`}>Call requester: {assignment.bloodRequest.contactPersonName} · {assignment.bloodRequest.contactMobileNumber}</a>}
                {['Awaiting Response', 'Assigned'].includes(assignment.status) && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={() => donorResponse(assignment._id, { response: 'accept' })} className="rounded-full bg-blood-700 px-4 py-2 text-sm font-semibold text-white">Accept</button><button type="button" disabled={saving} onClick={() => donorResponse(assignment._id, { response: 'decline' })} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-blood-700 ring-1 ring-blood-200">Decline</button></div>}
                {['Awaiting Response', 'Assigned'].includes(assignment.status) && <AlternativeForm assignment={assignment} onSubmit={donorResponse} disabled={saving} />}
              </article>
            ))}</div>}
          </div>

          <div className="rounded-3xl bg-white p-5 ring-1 ring-blood-100">
            <div className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5 text-jci-deep" /><h2 className="font-bold text-warm-900">My donations</h2></div>
            {donations.length === 0 ? <p className="mt-4 text-sm text-warm-600">No completed donations recorded.</p> : <div className="mt-4 space-y-3">{donations.map((donation) => (
              <article key={donation._id} className="rounded-2xl bg-jci-soft p-4"><p className="font-semibold text-warm-900">{donation.request?.patientName || 'Confirmed donation'}</p><p className="mt-1 text-sm text-warm-600">Confirmed donation · {donation.actualDonationDate ? new Date(donation.actualDonationDate).toLocaleDateString() : 'Donation date unavailable'}</p><p className="mt-1 text-xs text-warm-500">{donation.request?.requestCode || donation.request?.hospitalName}</p></article>
            ))}</div>}
          </div>

          <div className="rounded-3xl bg-white p-5 ring-1 ring-blood-100">
            <h2 className="font-bold text-warm-900">Responses to my requests</h2>
            {requestAssignments.length === 0 ? <p className="mt-4 text-sm text-warm-600">No assigned donors for your requests.</p> : <div className="mt-4 space-y-3">{requestAssignments.map((assignment) => (
              <article key={assignment._id} className="rounded-2xl bg-blood-50/60 p-4">
                <p className="font-semibold text-warm-900">{assignment.request?.patientName || 'Blood request'} · {assignment.status}</p>
                <p className="mt-1 text-sm text-warm-600">{assignment.donor?.fullName || 'Assigned donor'}{assignment.donor?.mobileNumber ? ` · ${assignment.donor.mobileNumber}` : ''}</p>
                {assignment.proposedArrivalDateTime && <p className="mt-1 text-sm text-warm-600">Proposed: {new Date(assignment.proposedArrivalDateTime).toLocaleString()}</p>}
                {assignment.status === 'Alternative Proposed' && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={() => requesterResponse(assignment._id, 'accept_alternative')} className="rounded-full bg-blood-700 px-4 py-2 text-sm font-semibold text-white">Accept alternative time</button><button type="button" disabled={saving} onClick={() => requesterResponse(assignment._id, 'decline_alternative')} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-blood-700 ring-1 ring-blood-200">Decline alternative time</button></div>}
              </article>
            ))}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

function AlternativeForm({ assignment, onSubmit, disabled }) {
  const [value, setValue] = useState('');
  return (
    <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); if (value) onSubmit(assignment._id, { response: 'propose', proposedArrivalDateTime: value }); }}>
      <label className="text-xs font-semibold text-warm-600">Alternative date and time<input type="datetime-local" value={value} onChange={(event) => setValue(event.target.value)} className="mt-1 block h-10 rounded-xl border border-warm-200 px-3" /></label>
      <button type="submit" disabled={disabled || !value} className="h-10 rounded-full bg-white px-4 text-sm font-semibold text-blood-700 ring-1 ring-blood-200">Propose another time</button>
    </form>
  );
}
