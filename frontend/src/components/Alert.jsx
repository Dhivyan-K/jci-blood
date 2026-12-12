import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const tones = {
  error: { icon: AlertCircle, classes: 'bg-blood-50 text-blood-700 ring-blood-200', role: 'alert' },
  success: { icon: CheckCircle2, classes: 'bg-jci-soft text-jci-deep ring-jci/25', role: 'status' },
  info: { icon: Info, classes: 'bg-warm-50 text-warm-700 ring-warm-200', role: 'status' },
};

export default function Alert({ tone = 'info', children }) {
  const { icon: Icon, classes, role } = tones[tone];

  return (
    <p
      role={role}
      className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium leading-relaxed ring-1 ${classes}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
