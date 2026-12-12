import { useState } from 'react';
import { Eye, EyeOff, HeartPulse, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, inputClassName } from '../components/ui.jsx';
import { useAdminAuth } from '../context/AdminContext.jsx';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { signIn } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Enter your administrator username and password.');
      return;
    }
    setSaving(true);
    try {
      await signIn(username, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (requestError) {
      setError(requestError.status === 401
        ? 'Sign-in rejected. Check your credentials and confirm an active administrator was provisioned in this backend database.'
        : requestError.message || 'Administrator sign-in failed.');
    } finally {
      setSaving(false);
    }
  };

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 py-10">
    <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-rose-100 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-orange-50 blur-3xl" />
    <div className="relative grid w-full max-w-[920px] overflow-hidden rounded-[30px] border border-white bg-white shadow-pop md:grid-cols-[1.04fr_.96fr]">
      <section className="hidden min-h-[560px] flex-col justify-between bg-gradient-to-br from-[#681423] via-[#8e1d31] to-[#bb3345] p-10 text-white md:flex lg:p-12">
        <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15"><HeartPulse className="h-6 w-6" /></span><span><span className="block font-display text-sm font-extrabold">JCI Blood Connect</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.18em] text-rose-100">Admin console</span></span></div>
        <div className="max-w-sm"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.15em] text-rose-100 ring-1 ring-white/15"><ShieldCheck className="h-3.5 w-3.5" />Authorized access only</span><h1 className="mt-5 font-display text-4xl font-extrabold leading-tight">Coordinate care, securely.</h1><p className="mt-4 text-sm leading-6 text-rose-100/85">Review requests, coordinate donor responses and follow confirmed donation progress.</p></div>
        <p className="text-[10px] text-rose-100/60">JCI Blood Connect · Administration</p>
      </section>
      <section className="flex min-h-[560px] flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
        <div className="mb-8 flex items-center gap-3 md:hidden"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-wine-600 text-white"><HeartPulse className="h-6 w-6" /></span><span className="font-display text-sm font-extrabold text-ink">JCI Blood Connect Admin</span></div>
        <p className="text-xs font-extrabold uppercase tracking-[.15em] text-wine-600">Administrator sign-in</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">Welcome back</h2><p className="mt-2 text-sm leading-6 text-muted">Sign in with an administrator account provisioned by your system operator.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Field label="Admin username"><input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClassName()} required /></Field>
          <Field label="Password"><span className="relative block"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={`${inputClassName()} pl-10 pr-10`} required /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} title={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 hover:text-stone-600 focus:outline-none focus:ring-2 focus:ring-wine-200">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span></Field>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={saving}>{saving ? 'Verifying credentials…' : 'Sign in securely'}</Button>
        </form>
        <p className="mt-6 text-center text-[10px] leading-5 text-stone-400">Admin accounts are provisioned through the secure backend seed command. Public Admin registration is disabled.</p>
      </section>
    </div>
  </main>;
}
