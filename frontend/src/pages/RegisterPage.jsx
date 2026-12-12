import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AtSign, ShieldCheck, User } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import FloatingField from '../components/FloatingField.jsx';
import PrimaryButton from '../components/PrimaryButton.jsx';
import useAuth from '../hooks/useAuth.js';
import useForm from '../hooks/useForm.js';
import { riseIn, stagger } from '../lib/motion.js';
import { validateRegister } from '../lib/validators.js';

const INITIAL_VALUES = { fullName: '', username: '', password: '', confirmPassword: '' };

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState(null);

  const form = useForm({ initialValues: INITIAL_VALUES, validate: validateRegister });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signUp(values);
      navigate('/login', {
        replace: true,
        state: { registered: true, username: values.username.trim() },
      });
    } catch (error) {
      if (error.kind === 'duplicate') {
        form.setRemoteError('username', 'That username is already taken. Try another one.');
      } else {
        setFormError(error.message);
      }
    }
  });

  return (
    <motion.div variants={stagger()} initial="hidden" animate="show">
      <motion.div variants={riseIn}>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-jci-deep">
          Create account
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-blood-900 sm:text-[2.6rem]">
          Join the lifeline
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-warm-600">
          Four quick details and you’re part of JCI Blood Connect.
        </p>
      </motion.div>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        {formError && (
          <motion.div variants={riseIn}>
            <Alert tone="error">{formError}</Alert>
          </motion.div>
        )}

        <motion.div variants={riseIn}>
          <FloatingField
            label="Full name"
            icon={User}
            autoComplete="name"
            {...form.field('fullName')}
          />
        </motion.div>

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
            autoComplete="new-password"
            {...form.field('password')}
          />
        </motion.div>

        <motion.div variants={riseIn}>
          <FloatingField
            label="Confirm password"
            type="password"
            icon={ShieldCheck}
            autoComplete="new-password"
            {...form.field('confirmPassword')}
          />
        </motion.div>

        <motion.div variants={riseIn} className="pt-3">
          <PrimaryButton type="submit" loading={form.submitting} className="w-full">
            {form.submitting ? 'Creating account…' : 'Create account'}
          </PrimaryButton>
        </motion.div>
      </form>

      <motion.p variants={riseIn} className="mt-7 text-center text-[15px] text-warm-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-blood-700 underline-offset-4 hover:underline">
          Log in
        </Link>
      </motion.p>
    </motion.div>
  );
}
