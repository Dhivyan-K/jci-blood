import { useEffect, useState } from 'react';
import { Droplet, Save } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import PrimaryButton from '../components/PrimaryButton.jsx';
import useAuth from '../hooks/useAuth.js';
import { getDonor, updateAvailability, updateDonor } from '../lib/userService.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMPTY = {
  fullName: '',
  dateOfBirth: '',
  age: '',
  gender: '',
  mobileNumber: '',
  bloodGroup: '',
  district: '',
  cityArea: '',
  fullAddress: '',
  lastDonationDate: '',
  availabilityStatus: 'Available',
  healthEligibilityDeclaration: false,
  shareConsent: false,
  privacyAcknowledgement: false,
};

const inputClass =
  'mt-2 h-12 w-full rounded-2xl border border-warm-200 bg-white px-4 text-[15px] text-warm-900 outline-none transition focus:border-jci/60 focus:ring-2 focus:ring-jci/10';
const labelClass = 'text-sm font-semibold text-warm-700';

function todayInputValue() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export default function DonatePage() {
  const { user } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [existing, setExisting] = useState(false);
  const [lastConfirmedDate, setLastConfirmedDate] = useState(null);

  useEffect(() => {
    let active = true;
    getDonor()
      .then((donor) => {
        if (!active) return;
        if (donor) {
          setExisting(true);
          setLastConfirmedDate(donor.lastConfirmedDonationDate || null);
          setValues({
            ...EMPTY,
            fullName: donor.fullName || user?.fullName || '',
            dateOfBirth: donor.dateOfBirth ? donor.dateOfBirth.slice(0, 10) : '',
            age: donor.age ?? '',
            gender: donor.gender || '',
            mobileNumber: donor.mobileNumber || '',
            bloodGroup: donor.bloodGroup || '',
            district: donor.district || '',
            cityArea: donor.cityArea || '',
            fullAddress: donor.fullAddress || '',
            lastDonationDate: donor.lastDonationDate ? donor.lastDonationDate.slice(0, 10) : '',
            availabilityStatus: donor.availabilityStatus || 'Available',
            healthEligibilityDeclaration: donor.healthEligibilityDeclaration ?? false,
            shareConsent: donor.shareConsent ?? false,
            privacyAcknowledgement: donor.privacyAcknowledgement ?? false,
          });
        } else {
          setLastConfirmedDate(null);
          setValues((current) => ({ ...current, fullName: user?.fullName || '' }));
        }
      })
      .catch((error) => setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not load your donor profile.' }))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [user?.fullName]);

  const setField = (event) => {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!values.fullName.trim()) next.fullName = 'Enter the donor full name';
    if (!values.dateOfBirth && !values.age) next.dateOfBirth = 'Enter age or date of birth';
    if (values.age && (!Number.isInteger(Number(values.age)) || Number(values.age) < 18 || Number(values.age) > 100)) next.age = 'Enter a valid age from 18 to 100';
    if (!values.gender) next.gender = 'Select a gender';
    if (!/^[0-9+\-\s]{7,15}$/.test(values.mobileNumber)) next.mobileNumber = 'Enter a valid mobile number';
    if (!values.bloodGroup) next.bloodGroup = 'Select a blood group';
    if (!values.district.trim()) next.district = 'Enter a district';
    if (!values.cityArea.trim()) next.cityArea = 'Enter a city or area';
    if (!values.fullAddress.trim()) next.fullAddress = 'Enter your full address';
    if (values.lastDonationDate) {
      const parsedLastDate = new Date(`${values.lastDonationDate}T00:00:00`);
      if (Number.isNaN(parsedLastDate.getTime())) {
        next.lastDonationDate = 'Enter a valid last donated date';
      } else if (values.lastDonationDate > todayInputValue()) {
        next.lastDonationDate = 'Last donated date cannot be in the future';
      }
    }
    if (!values.healthEligibilityDeclaration) next.healthEligibilityDeclaration = 'Please confirm the health eligibility declaration';
    if (!values.shareConsent) next.shareConsent = 'Consent is required before sharing your contact details';
    if (!values.privacyAcknowledgement) next.privacyAcknowledgement = 'Please acknowledge the privacy notice';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...values,
        age: values.age ? Number(values.age) : null,
        dateOfBirth: values.dateOfBirth || null,
        lastDonationDate: values.lastDonationDate || null,
      };
      const donor = await updateDonor(payload);
      setExisting(true);
      setValues((current) => ({
        ...current,
        lastDonationDate: donor.lastDonationDate ? donor.lastDonationDate.slice(0, 10) : '',
        availabilityStatus: donor.availabilityStatus,
      }));
      setMessage({ tone: 'success', text: existing ? 'Your donor profile was updated.' : 'Your donor profile was saved.' });
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not save your donor profile.' });
    } finally {
      setSaving(false);
    }
  };

  const changeAvailability = async (availabilityStatus) => {
    setSaving(true);
    setMessage(null);
    try {
      await updateAvailability(availabilityStatus);
      setValues((current) => ({ ...current, availabilityStatus }));
      setMessage({ tone: 'success', text: `Availability changed to ${availabilityStatus}.` });
    } catch (error) {
      setMessage({ tone: 'error', text: error.response?.data?.message || 'Could not update availability.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="rounded-3xl bg-white/70 p-8 text-warm-600 ring-1 ring-blood-100">Loading donor profile…</div>;

  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blood-100 text-blood-700"><Droplet className="h-5 w-5" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-jci-deep">Become a donor</p>
          <h1 className="mt-1 text-3xl font-bold text-blood-900">{existing ? 'Edit donor profile' : 'Donate blood'}</h1>
        </div>
      </div>

      {message && <div className="mt-5"><Alert tone={message.tone}>{message.text}</Alert></div>}

      {existing && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-blood-100">
          <span className="text-sm font-semibold text-warm-700">Availability</span>
          {['Available', 'Not Available'].map((status) => (
            <button key={status} type="button" disabled={saving} onClick={() => changeAvailability(status)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${values.availabilityStatus === status ? 'bg-blood-700 text-white' : 'bg-blood-50 text-blood-700'}`}>
              {status}
            </button>
          ))}
        </div>
      )}

      <form noValidate onSubmit={onSubmit} className="mt-6 rounded-3xl bg-white/90 p-5 shadow-pill ring-1 ring-blood-100 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className={labelClass}>Full name</label><input name="fullName" value={values.fullName} onChange={setField} className={inputClass} readOnly /><p className="mt-1 text-xs text-warm-500">Populated from your account profile.</p></div>
          <div><label className={labelClass}>Date of birth</label><input type="date" name="dateOfBirth" max={todayInputValue()} value={values.dateOfBirth} onChange={setField} className={inputClass} />{errors.dateOfBirth && <p className="mt-1 text-xs text-blood-600">{errors.dateOfBirth}</p>}</div>
          <div><label className={labelClass}>Age</label><input type="number" min="18" max="100" name="age" value={values.age} onChange={setField} className={inputClass} />{errors.age && <p className="mt-1 text-xs text-blood-600">{errors.age}</p>}</div>
          <div><label className={labelClass}>Gender</label><select name="gender" value={values.gender} onChange={setField} className={inputClass}><option value="">Select gender</option>{['Male', 'Female', 'Other', 'Prefer not to say'].map((v) => <option key={v}>{v}</option>)}</select>{errors.gender && <p className="mt-1 text-xs text-blood-600">{errors.gender}</p>}</div>
          <div><label className={labelClass}>Mobile number</label><input type="tel" name="mobileNumber" value={values.mobileNumber} onChange={setField} className={inputClass} />{errors.mobileNumber && <p className="mt-1 text-xs text-blood-600">{errors.mobileNumber}</p>}</div>
          <div><label className={labelClass}>Blood group</label><select name="bloodGroup" value={values.bloodGroup} onChange={setField} className={inputClass}><option value="">Select blood group</option>{BLOOD_GROUPS.map((v) => <option key={v}>{v}</option>)}</select>{errors.bloodGroup && <p className="mt-1 text-xs text-blood-600">{errors.bloodGroup}</p>}</div>
          <div><label className={labelClass}>District</label><input name="district" value={values.district} onChange={setField} className={inputClass} />{errors.district && <p className="mt-1 text-xs text-blood-600">{errors.district}</p>}</div>
          <div><label className={labelClass}>City / Area</label><input name="cityArea" value={values.cityArea} onChange={setField} className={inputClass} />{errors.cityArea && <p className="mt-1 text-xs text-blood-600">{errors.cityArea}</p>}</div>
          <div className="sm:col-span-2"><label className={labelClass}>Full address / locality</label><textarea name="fullAddress" value={values.fullAddress} onChange={setField} rows="3" className={`${inputClass} h-auto py-3`} />{errors.fullAddress && <p className="mt-1 text-xs text-blood-600">{errors.fullAddress}</p>}</div>
          <div>
            <label htmlFor="lastDonationDate" className={labelClass}>Last Donated Date</label>
            <input
              id="lastDonationDate"
              type="date"
              name="lastDonationDate"
              max={todayInputValue()}
              value={values.lastDonationDate}
              onChange={setField}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-warm-500">Enter the date of your most recent blood donation.</p>
            {lastConfirmedDate && (
              <p className="mt-1 text-xs text-warm-600">
                Requester-confirmed donation record: {new Date(lastConfirmedDate).toLocaleDateString()}
              </p>
            )}
            {errors.lastDonationDate && <p className="mt-1 text-xs text-blood-600">{errors.lastDonationDate}</p>}
          </div>
        </div>

        <div className="mt-6 space-y-3 border-t border-warm-100 pt-5">
          {[
            ['healthEligibilityDeclaration', 'I confirm that I am making this eligibility declaration honestly and will follow any medical guidance provided by the collection professional.'],
            ['shareConsent', 'I consent to sharing my necessary contact details with an assigned requester.'],
            ['privacyAcknowledgement', 'I acknowledge how JCI Blood Connect will use and protect the information I provide.'],
          ].map(([name, text]) => (
            <label key={name} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-warm-700">
              <input type="checkbox" name={name} checked={values[name]} onChange={setField} className="mt-1 h-4 w-4 accent-blood-700" />
              <span>{text}</span>
            </label>
          ))}
          {Object.entries(errors).filter(([name]) => name.endsWith('Declaration') || name.endsWith('Consent') || name.endsWith('Acknowledgement')).map(([name, text]) => <p key={name} className="text-xs text-blood-600">{text}</p>)}
        </div>

        <PrimaryButton type="submit" loading={saving} className="mt-6"><Save className="h-4 w-4" />{existing ? 'Save changes' : 'Register as donor'}</PrimaryButton>
      </form>
    </section>
  );
}
