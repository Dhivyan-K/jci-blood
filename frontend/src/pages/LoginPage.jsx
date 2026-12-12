import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AtSign } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import FloatingField from '../components/FloatingField.jsx';
import PrimaryButton from '../components/PrimaryButton.jsx';
import useAuth from '../hooks/useAuth.js';
import useForm from '../hooks/useForm.js';
import { riseIn, stagger } from '../lib/motion.js';
import { validateLogin } from '../lib/validators.js';

// Only return to in-app paths; never bounce back to the auth screens.
const AUTH_PATHS = ['/login', '/register', '/'];
const safeDestination = (from) =>
  typeof from === 'string' && from.startsWith('/') && !AUTH_PATHS.includes(from) ? from : '/home';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState(null);

  const justRegistered = Boolean(location.state?.registered);
  const form = useForm({
    initialValues: { username: location.state?.username ?? '', password: '' },
    validate: validateLogin,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signIn(values);
      navigate(safeDestination(location.state?.from), { replace: true });
    } catch (error) {
      setFormError(error.message);
    }
  });

  return (
    <motion.div variants={stagger()} initial="hidden" animate="show">
      <motion.div variants={riseIn}>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-jci-deep">Log in</p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-blood-900 sm:text-[2.6rem]">
          Welcome back
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-warm-600">
          Enter your username and password to continue.
        </p>
      </motion.div>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        {justRegistered && !formError && (
          <motion.div variants={riseIn}>
            <Alert tone="success">Your account is ready. Log in to continue.</Alert>
          </motion.div>
        )}
        {formError && (
          <motion.div variants={riseIn}>
            <Alert tone="error">{formError}</Alert>
          </motion.div>
        )}

        <motion.div variants={riseIn}>
          <FloatingField
            label="Username"
            icon={AtSign}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            {...form.field('username')}
          />
        </motion.div>

        <motion.div variants={riseIn}>
          <FloatingField
            label="Password"
            type="password"
            autoComplete="current-password"
            {...form.field('password')}
          />
        </motion.div>

        <motion.div variants={riseIn} className="pt-3">
          <PrimaryButton type="submit" loading={form.submitting} className="w-full">
            {form.submitting ? 'Logging in…' : 'Log in'}
          </PrimaryButton>
        </motion.div>
      </form>

      <motion.p variants={riseIn} className="mt-7 text-center text-[15px] text-warm-600">
        New here?{' '}
        <Link
          to="/register"
          className="font-semibold text-blood-700 underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </motion.p>
    </motion.div>
  );
}
