import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

const statusTones = {
  Emergency: 'bg-red-50 text-red-700 ring-red-200',
  Critical: 'bg-red-50 text-red-700 ring-red-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
  Urgent: 'bg-orange-50 text-orange-700 ring-orange-200',
  Normal: 'bg-stone-100 text-stone-700 ring-stone-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Pending Review': 'bg-amber-50 text-amber-700 ring-amber-200',
  Submitted: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Under Review': 'bg-sky-50 text-sky-700 ring-sky-200',
  Approved: 'bg-blue-50 text-blue-700 ring-blue-200',
  'Searching Donors': 'bg-blue-50 text-blue-700 ring-blue-200',
  'Donors Assigned': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Awaiting Response': 'bg-amber-50 text-amber-700 ring-amber-200',
  Coordination: 'bg-violet-50 text-violet-700 ring-violet-200',
  'Alternative Proposed': 'bg-sky-50 text-sky-700 ring-sky-200',
  'Alternative Accepted': 'bg-teal-50 text-teal-700 ring-teal-200',
  'Alternative Declined': 'bg-stone-100 text-stone-600 ring-stone-200',
  'Donation Pending': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Donation Confirmed': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Correction Pending': 'bg-amber-50 text-amber-800 ring-amber-200',
  'Donor Confirmed': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Accepted: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Fulfilled: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Alternative Time Proposed': 'bg-sky-50 text-sky-700 ring-sky-200',
  'Alternative Time Accepted': 'bg-teal-50 text-teal-700 ring-teal-200',
  Unfulfilled: 'bg-orange-50 text-orange-700 ring-orange-200',
  Inactive: 'bg-stone-100 text-stone-600 ring-stone-200',
  disabled: 'bg-stone-100 text-stone-600 ring-stone-200',
  Blocked: 'bg-stone-100 text-stone-600 ring-stone-200',
  Unavailable: 'bg-stone-100 text-stone-600 ring-stone-200',
  'Not Available': 'bg-stone-100 text-stone-600 ring-stone-200',
  'Not Donated': 'bg-orange-50 text-orange-700 ring-orange-200',
  Cancelled: 'bg-stone-100 text-stone-600 ring-stone-200',
  Archived: 'bg-stone-100 text-stone-500 ring-stone-200',
  Declined: 'bg-stone-100 text-stone-600 ring-stone-200',
  'New Request': 'bg-rose-50 text-rose-700 ring-rose-200',
  'Donor Response': 'bg-blue-50 text-blue-700 ring-blue-200',
  'Alternative Time': 'bg-sky-50 text-sky-700 ring-sky-200',
  'New Donor': 'bg-teal-50 text-teal-700 ring-teal-200',
  'New User': 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'Request Update': 'bg-violet-50 text-violet-700 ring-violet-200',
  Request: 'bg-blue-50 text-blue-700 ring-blue-200',
  Assignment: 'bg-violet-50 text-violet-700 ring-violet-200',
  Donor: 'bg-teal-50 text-teal-700 ring-teal-200',
  Registration: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Admin: 'bg-stone-100 text-stone-600 ring-stone-200',
};

export function Badge({ children, className = '' }) {
  const tone = statusTones[children] || 'bg-stone-100 text-stone-600 ring-stone-200';
  return <span className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[11px] font-bold leading-tight ring-1 ring-inset ${tone} ${className}`}>{children}</span>;
}

export function Avatar({ name = 'Admin', size = 'md', className = '' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'A';
  const sizes = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-14 w-14 text-base' };
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-200 to-wine-100 font-extrabold text-wine-700 ring-1 ring-rose-200 ${sizes[size]} ${className}`}>{initials}</span>;
}

export function Button({ children, onClick, variant = 'primary', size = 'md', className = '', type = 'button', disabled = false, ...props }) {
  const variants = {
    primary: 'bg-wine-600 text-white shadow-sm hover:bg-wine-700 focus:ring-wine-200',
    secondary: 'bg-white text-ink ring-1 ring-stone-200 hover:bg-stone-50 focus:ring-stone-200',
    subtle: 'bg-transparent text-muted hover:bg-stone-100 hover:text-ink focus:ring-stone-200',
    danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus:ring-red-200',
    success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus:ring-emerald-200',
  };
  const sizes = { sm: 'h-8 gap-1.5 px-3 text-xs', md: 'h-10 gap-2 px-4 text-sm', lg: 'h-12 gap-2 px-5 text-sm' };
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center rounded-xl font-semibold transition duration-150 focus:outline-none focus:ring-4 disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`} {...props}>{children}</button>;
}

export function IconButton({ children, label, className = '', ...props }) {
  return <button type="button" aria-label={label} title={label} className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-stone-100 hover:text-ink focus:outline-none focus:ring-4 focus:ring-stone-200 disabled:pointer-events-none disabled:opacity-40 ${className}`} {...props}>{children}</button>;
}

export function ActionIconButton({ children, label, tone = 'neutral', className = '', ...props }) {
  const tones = {
    neutral: 'text-stone-500 hover:bg-stone-100 hover:text-ink focus:ring-stone-200',
    wine: 'text-wine-600 hover:bg-wine-50 hover:text-wine-700 focus:ring-wine-100',
    emerald: 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 focus:ring-emerald-100',
    amber: 'text-amber-600 hover:bg-amber-50 hover:text-amber-700 focus:ring-amber-100',
    danger: 'text-red-600 hover:bg-red-50 hover:text-red-700 focus:ring-red-100',
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus:outline-none focus:ring-2 disabled:pointer-events-none disabled:opacity-40 ${tones[tone] || tones.neutral} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[.16em] text-wine-600">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-extrabold tracking-[-.035em] text-ink sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, action, children, className = '', contentClassName = '' }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-stone-200/80 bg-white shadow-soft ${className}`}>
      {(title || action) && <div className="flex items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
        <div>{title && <h2 className="text-sm font-extrabold text-ink">{title}</h2>}{subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}</div>
        {action}
      </div>}
      <div className={contentClassName}>{children}</div>
    </section>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search…', className = '' }) {
  return <label className={`relative block ${className}`}><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-10 w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-wine-300 focus:ring-4 focus:ring-wine-50" /></label>;
}

export function SelectBox({ label, value, onChange, options, className = '' }) {
  return <label className={`flex items-center gap-2 ${className}`}>{label && <span className="whitespace-nowrap text-xs font-semibold text-muted">{label}</span>}<select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 min-w-0 rounded-xl border border-stone-200 bg-white px-3 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50">{options.map((option) => typeof option === 'string' ? <option key={option} value={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function DataTable({ columns, rows, pageSize = 8, emptyMessage = 'No matching records found.', getRowKey = (row) => row._id ?? row.id, onSortChange }) {
  const [sort, setSort] = useState({ key: '', direction: 'asc' });
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [rows]);
  const sortedRows = useMemo(() => {
    if (!sort.key) return rows;
    return [...rows].sort((a, b) => {
      const left = a[sort.key] ?? '';
      const right = b[sort.key] ?? '';
      const result = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: 'base' });
      return sort.direction === 'asc' ? result : -result;
    });
  }, [rows, sort]);
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (column) => {
    if (!column.sortKey) return;
    setPage(1);
    const next = { key: column.sortKey, direction: sort.key === column.sortKey && sort.direction === 'asc' ? 'desc' : 'asc' };
    setSort(next);
    onSortChange?.(next);
  };

  return (
    <div>
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead><tr className="border-b border-stone-100 bg-stone-50/70">
            {columns.map((column) => <th key={column.key} className={`px-5 py-3 text-[10px] font-extrabold uppercase tracking-[.11em] text-stone-500 ${column.headerClass || ''}`}>
              {column.sortKey ? <button type="button" onClick={() => toggleSort(column)} className="inline-flex items-center gap-1.5 hover:text-ink">{column.label}{sort.key === column.sortKey ? sort.direction === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}</button> : column.label}
            </th>)}
          </tr></thead>
          <tbody className="divide-y divide-stone-100">
            {visibleRows.map((row) => <tr key={getRowKey(row)} className="group transition hover:bg-rose-50/30">{columns.map((column) => <td key={column.key} className={`px-5 py-3.5 align-middle text-sm text-ink ${column.cellClass || ''}`}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      {visibleRows.length === 0 && <div className="px-5 py-14 text-center text-sm text-muted">{emptyMessage}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3.5">
        <span className="text-xs text-muted">{rows.length === 0 ? 'No records' : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, rows.length)} of ${rows.length}`}</span>
        <div className="flex items-center gap-1">
          <IconButton label="Previous page" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}><ChevronLeft className="h-4 w-4" /></IconButton>
          <span className="min-w-16 text-center text-xs font-semibold text-muted">Page {safePage} of {pageCount}</span>
          <IconButton label="Next page" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}><ChevronRight className="h-4 w-4" /></IconButton>
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'max-w-xl' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className={`page-in max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-pop sm:rounded-3xl ${size}`}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-stone-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <div><h2 id="modal-title" className="text-lg font-extrabold text-ink">{title}</h2>{subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}</div>
          <IconButton label="Close" onClick={onClose}><X className="h-4 w-4" /></IconButton>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}

export function Field({ label, children, hint, error, className = '' }) {
  return <label className={`block ${className}`}><span className="mb-1.5 block text-xs font-bold text-stone-600">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}{error && <span role="alert" className="mt-1 block text-[11px] font-semibold text-red-600">{error}</span>}</label>;
}

export function inputClassName() {
  return 'h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-stone-400 focus:border-wine-300 focus:ring-4 focus:ring-wine-50';
}

export function EmptyState({ icon: Icon, title, description }) {
  return <div className="flex flex-col items-center px-6 py-14 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">{Icon && <Icon className="h-5 w-5" />}</span><p className="mt-4 text-sm font-bold text-ink">{title}</p>{description && <p className="mt-1 max-w-sm text-xs leading-5 text-muted">{description}</p>}</div>;
}

export function ReadonlyRow({ label, children }) {
  return <div className="flex flex-col gap-1 border-b border-stone-100 py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6"><span className="text-xs font-semibold text-muted">{label}</span><span className="text-sm font-semibold text-ink sm:text-right">{children || '—'}</span></div>;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  subtitle,
  description,
  recordLabel,
  warning,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  requireReason = false,
  showReason = false,
  reasonLabel = 'Audit reason',
  reasonPlaceholder = 'Enter the reason for this action…',
  busy = false,
  error = '',
  children,
}) {
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!open) return null;
  const trimmed = reason.trim();
  const invalidReason = requireReason && trimmed.length < 4;

  const submit = (event) => {
    event.preventDefault();
    if (invalidReason || busy) return;
    onConfirm(trimmed);
  };

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} size="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {recordLabel && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs">
            <span className="block text-[10px] font-bold uppercase tracking-[.12em] text-stone-400">Affected record</span>
            <strong className="mt-1 block text-sm text-ink">{recordLabel}</strong>
          </div>
        )}
        {description && <p className="text-sm leading-6 text-stone-700">{description}</p>}
        {warning && (
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{warning}</span>
          </div>
        )}
        {children}
        {(showReason || requireReason) && (
          <Field
            label={requireReason ? `${reasonLabel} (required)` : `${reasonLabel} (optional)`}
            hint={requireReason ? 'Minimum 4 characters. Recorded in backend audit history.' : 'Recorded in backend audit history.'}
          >
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              required={requireReason}
              minLength={requireReason ? 4 : undefined}
              maxLength={1000}
              placeholder={reasonPlaceholder}
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-ink outline-none focus:border-wine-300 focus:ring-4 focus:ring-wine-50"
            />
          </Field>
        )}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant={confirmVariant} disabled={busy || invalidReason}>
            {busy ? 'Processing…' : confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
