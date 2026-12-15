import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, ChevronLeft, ChevronRight, Clock, User, X, Zap } from 'lucide-react';

export const fmtMoney = (n: number | string | null | undefined): string => {
  const num = typeof n === 'string' ? parseFloat(n) : (n as number | null | undefined);
  if (num === null || num === undefined || isNaN(num)) return '-';
  return new Intl.NumberFormat('vi-VN').format(num) + 'đ';
};

export const fmtDate = (d: string | null | undefined): string => {
  if (!d) return '-';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('vi-VN');
};

export const fmtDateTime = (d: string | null | undefined): string => {
  if (!d) return '-';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleString('vi-VN');
};

export const cls = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter(Boolean).join(' ');

type Tone = 'navy' | 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'purple' | 'cyan';

const badgeTones: Record<Tone, string> = {
  navy: 'bg-blue-50 text-[#1877F2]',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-50 text-blue-700',
  purple: 'bg-purple-50 text-purple-700',
  cyan: 'bg-cyan-50 text-cyan-700',
};

export const Badge: React.FC<{ tone?: Tone; children: React.ReactNode }> = ({ tone = 'slate', children }) => (
  <span className={cls('inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold', badgeTones[tone])}>
    {children}
  </span>
);

export const statusTone = (status: string): Tone => {
  const s = status.toLowerCase();
  if (['paid', 'verified', 'approved', 'active', 'issued', 'available', 'working', 'resolved', 'closed', 'completed', 'handed_over', 'planned', 'done', 'executed'].includes(s)) return 'green';
  if (['partially_paid', 'pending', 'requested', 'in_progress', 'assigned', 'maintenance', 'draft', 'damaged', 'open', 'in_review'].includes(s)) return 'amber';
  if (['unpaid', 'rejected', 'refunded', 'overdue', 'lost', 'critical', 'high', 'canceled', 'cancelled'].includes(s)) return 'red';
  if (['retired', 'medium', 'low'].includes(s)) return 'slate';
  return 'navy';
};

export const statusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    paid: 'Đã thu', unpaid: 'Chưa thu', partially_paid: 'Thu một phần', overdue: 'Quá hạn',
    verified: 'Đã xác nhận', pending: 'Chờ xử lý', requested: 'Chờ bàn giao', issued: 'Đã phát hành',
    rejected: 'Từ chối', refunded: 'Đã hoàn tiền',
    approved: 'Đã duyệt', active: 'Đang áp dụng', draft: 'Nháp',
    available: 'Hoạt động', maintenance: 'Đang bảo trì', closed: 'Đóng',
    working: 'Hoạt động', damaged: 'Hỏng', retired: 'Thanh lý', lost: 'Mất',
    open: 'Mở', assigned: 'Đã phân công', in_progress: 'Đang thực hiện', resolved: 'Đã xử lý',
    completed: 'Hoàn tất', handed_over: 'Đã bàn giao', returned: 'Đã trả',
    planned: 'Đã lên lịch', executed: 'Đã thực hiện', refund: 'Hoàn tiền',
    cancelled: 'Đã hủy', canceled: 'Đã hủy',
    correction: 'Điều chỉnh', low: 'Thấp', medium: 'Trung bình', high: 'Cao', critical: 'Nghiêm trọng',
    submitted: 'Chờ duyệt', in_review: 'Đang xét duyệt', unmatched: 'Chưa khớp', reconciled: 'Đã đối soát',
    cash: 'Tiền mặt', bank_transfer: 'Chuyển khoản', gateway: 'Cổng thanh toán',
    checked_out: 'Đang mượn', done: 'Hoàn thành',
  };
  return labels[status] || status;
};

export const roomTypeLabel = (roomType: string): string => {
  const labels: Record<string, string> = {
    classroom: 'Phòng học',
    office: 'Phòng hành chính',
    laboratory: 'Phòng thí nghiệm',
    lab: 'Phòng thực hành',
    computer_lab: 'Phòng máy tính',
    library: 'Thư viện',
    hall: 'Hội trường',
    sports: 'Nhà đa năng',
    medical: 'Phòng y tế',
  };
  return labels[roomType] || roomType;
};

export const auditOperationLabel = (op: string): string => {
  const labels: Record<string, string> = {
    created: 'Tạo mới',
    updated: 'Cập nhật thông tin',
    assigned: 'Phân bổ phòng',
    condition_updated: 'Cập nhật tình trạng',
    work_completed: 'Hoàn tất sửa chữa / bảo trì',
    returned_condition: 'Ghi nhận tình trạng khi trả',
    repair_created: 'Lập phiếu sửa chữa',
    handler_assigned: 'Phân công nhân sự',
    progress: 'Cập nhật tiến độ',
    result_recorded: 'Ghi nhận kết quả',
    completed: 'Xác nhận hoàn thành',
    maintenance_scheduled: 'Lập lịch bảo trì',
    recurring_scheduled: 'Tạo kỳ bảo trì tiếp theo',
    submitted: 'Gửi yêu cầu phê duyệt',
    decision: 'Quyết định phê duyệt',
    executed: 'Thực thi điều chỉnh',
    requested: 'Gửi yêu cầu',
    handed_over: 'Bàn giao thiết bị',
    returned: 'Thu hồi thiết bị',
    reported: 'Báo cáo sự cố',
    classified: 'Phân loại mức độ',
    counted: 'Ghi nhận kiểm kê',
  };
  return labels[op] || op;
};

export const moneyTone = (status: string): Tone => {
  const s = status.toUpperCase();
  if (['PAID', 'PENDING'].includes(s)) return 'green';
  return 'amber';
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ title, subtitle, action, icon }) => (
  <div className="rounded-2xl bg-white border border-slate-200/90 shadow-soft-xs p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
      {icon && (
        <div
          className="w-12 h-12 sm:w-[52px] sm:h-[52px] rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">{subtitle}</p>}
      </div>
    </div>
    {action && <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
  </div>
);

type ButtonExtra = { size?: 'sm' | 'md' };

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]';

export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonExtra> = ({ size, type = 'button', ...props }) => (
  <button
    {...props}
    type={type}
    className={cls(
      size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 min-h-[38px] text-sm',
      'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] text-white font-semibold shadow-soft-xs',
      'hover:bg-[#1465D1] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
      FOCUS_RING,
      props.className,
    )}
  />
);

export const SecondaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonExtra> = ({ size, type = 'button', ...props }) => (
  <button
    {...props}
    type={type}
    className={cls(
      size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 min-h-[38px] text-sm',
      'inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold',
      'hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
      FOCUS_RING,
      props.className,
    )}
  />
);

export const DangerButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonExtra> = ({ size, type = 'button', ...props }) => (
  <button
    {...props}
    type={type}
    className={cls(
      size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 min-h-[38px] text-sm',
      'inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 text-white font-semibold',
      'hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700',
      props.className,
    )}
  />
);

interface FieldCtx {
  id: string;
  errorId?: string;
  hasError?: boolean;
}

const FieldContext = createContext<FieldCtx | null>(null);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => {
  const ctx = useContext(FieldContext);
  return (
    <input
      {...props}
      id={props.id ?? ctx?.id}
      aria-invalid={props['aria-invalid'] ?? (ctx?.hasError || undefined)}
      aria-describedby={props['aria-describedby'] ?? ctx?.errorId}
      className={cls(
        'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900',
        'focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/30 placeholder:text-slate-500',
        FOCUS_RING,
        props.className,
      )}
    />
  );
};

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => {
  const ctx = useContext(FieldContext);
  return (
    <select
      {...props}
      id={props.id ?? ctx?.id}
      aria-invalid={props['aria-invalid'] ?? (ctx?.hasError || undefined)}
      aria-describedby={props['aria-describedby'] ?? ctx?.errorId}
      className={cls(
        'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900',
        'focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/30',
        FOCUS_RING,
        props.className,
      )}
    />
  );
};

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => {
  const ctx = useContext(FieldContext);
  return (
    <textarea
      {...props}
      id={props.id ?? ctx?.id}
      aria-invalid={props['aria-invalid'] ?? (ctx?.hasError || undefined)}
      aria-describedby={props['aria-describedby'] ?? ctx?.errorId}
      className={cls(
        'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900',
        'focus:border-[#1877F2] focus:ring-2 focus:ring-[#1877F2]/30 placeholder:text-slate-500',
        FOCUS_RING,
        props.className,
      )}
    />
  );
};

export const Field: React.FC<{ label: string; required?: boolean; error?: string; children: React.ReactNode }> = ({
  label,
  required,
  error,
  children,
}) => {
  const id = useId();
  const errorId = error ? `${id}-err` : undefined;
  return (
    <FieldContext.Provider value={{ id, errorId, hasError: Boolean(error) }}>
      <div className="block">
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1 cursor-pointer">
          {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
        </label>
        {children}
        {error && (
          <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
            {error}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
};

export const Modal: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  open?: boolean;
}> = ({ title, onClose, children, footer, open = true }) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) dialog.showModal();

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => {
        if (dialog.open) dialog.close();
      };
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => { pressedOutside = isOutside(e); };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      onClose={() => { if (open) onClose(); }}
      className={cls(
        'm-auto p-0 bg-white rounded-2xl shadow-xl w-[calc(100vw-2rem)] max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200 text-left',
        !open && 'hidden',
      )}
    >
      {open && (
        <>
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
            <h1 id={titleId} className="text-base font-bold text-slate-900">{title}</h1>
            <button
              type="button"
              onClick={() => { if (dialogRef.current?.open) dialogRef.current.close(); else onClose(); }}
              aria-label="Đóng hộp thoại"
              className={cls('text-slate-600 hover:text-slate-900 cursor-pointer rounded-lg p-1 shrink-0', FOCUS_RING)}
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className="px-5 py-4">{children}</div>
          {footer && <div className="px-5 py-4 border-t border-slate-100 flex flex-wrap justify-end gap-2">{footer}</div>}
        </>
      )}
    </dialog>
  );
};

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  noteLabel?: string;
  noteValue?: string;
  notePlaceholder?: string;
  noteRequired?: boolean;
  onNoteChange?: (v: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'primary',
  busy = false,
  noteLabel,
  noteValue = '',
  notePlaceholder,
  noteRequired = false,
  onNoteChange,
  onConfirm,
  onClose,
}) => {
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    if (!open) {
      setNoteError('');
    }
  }, [open]);

  const handleConfirm = () => {
    if (noteRequired && !noteValue.trim()) {
      setNoteError(`Vui lòng nhập ${noteLabel ? noteLabel.toLowerCase() : 'lý do'}.`);
      return;
    }
    setNoteError('');
    onConfirm();
  };

  const ConfirmBtn = tone === 'danger' ? DangerButton : PrimaryButton;
  const showNote = Boolean(noteLabel || onNoteChange);

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <SecondaryButton type="button" autoFocus disabled={busy} onClick={onClose}>
            {cancelLabel}
          </SecondaryButton>
          <ConfirmBtn type="button" disabled={busy} onClick={handleConfirm}>
            {busy ? 'Đang xử lý...' : confirmLabel}
          </ConfirmBtn>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-700 leading-relaxed">{message}</p>
        {showNote && (
          <Field label={noteLabel || 'Ghi chú'} required={noteRequired} error={noteError || undefined}>
            <Textarea
              rows={3}
              value={noteValue}
              placeholder={notePlaceholder}
              onChange={(e) => {
                if (noteError && e.target.value.trim()) setNoteError('');
                onNoteChange?.(e.target.value);
              }}
            />
          </Field>
        )}
      </div>
    </Modal>
  );
};

export const Th: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({ scope = 'col', ...props }) => (
  <th
    scope={scope}
    {...props}
    className={cls('sticky top-0 z-10 bg-slate-50 px-4 py-3 text-left text-xs font-semibold text-slate-700 whitespace-nowrap', props.className)}
  />
);

export const Td: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = (props) => (
  <td {...props} className={cls('px-4 py-3 text-sm text-slate-700 border-t border-slate-100', props.className)} />
);

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={cls('bg-white rounded-2xl border border-slate-200 shadow-soft-xs overflow-hidden', className)}>
    {children}
  </div>
);

export const CardHeader: React.FC<{ title: string; action?: React.ReactNode }> = ({ title, action }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
    <h3 className="font-bold text-slate-900">{title}</h3>
    {action}
  </div>
);

export const TableWrap: React.FC<{ children: React.ReactNode; label?: string }> = ({ children, label = 'Bảng dữ liệu' }) => (
  <div tabIndex={0} role="region" aria-label={label} className={cls('overflow-x-auto max-w-full', FOCUS_RING)}>
    {children}
  </div>
);

export const Loading: React.FC<{ text?: string }> = ({ text = 'Đang tải dữ liệu...' }) => (
  <div role="status" aria-live="polite" className="py-5 px-1 space-y-4">
    <div className="top-loading-bar" aria-hidden="true" />
    <p className="text-sm font-medium text-slate-600">{text}</p>
    <div aria-hidden="true" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-24 rounded-2xl border border-slate-100 skeleton-shimmer" />
        <div className="h-24 rounded-2xl border border-slate-100 skeleton-shimmer" />
        <div className="h-24 rounded-2xl border border-slate-100 skeleton-shimmer" />
        <div className="h-24 rounded-2xl border border-slate-100 skeleton-shimmer" />
      </div>
      <div className="h-56 rounded-2xl border border-slate-100 skeleton-shimmer" />
    </div>
  </div>
);

export const ErrorBox: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3">
    <span>{message}</span>
    {onRetry && (
      <button type="button" onClick={onRetry} className={cls('font-semibold underline cursor-pointer shrink-0 rounded', FOCUS_RING)}>
        Thử lại
      </button>
    )}
  </div>
);

export const Empty: React.FC<{ text?: string; hint?: string; action?: React.ReactNode }> = ({
  text = 'Chưa có dữ liệu',
  hint,
  action,
}) => (
  <div className="py-10 px-4 text-center">
    <p className="text-sm font-medium text-slate-600">{text}</p>
    {hint && <p className="mt-1 text-xs text-slate-600">{hint}</p>}
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

export function useToast(durationMs = 4000) {
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setToast({ message, tone });
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setToast(null);
    }, durationMs);
  }, [durationMs]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  return { toast, showToast, clearToast };
}

export const Toast: React.FC<{ message: string; onClose: () => void; tone?: 'success' | 'error' }> = ({ message, onClose, tone = 'success' }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    aria-live={tone === 'error' ? 'assertive' : 'polite'}
    className="fixed top-4 left-4 right-4 sm:left-auto z-[60] flex items-center gap-3 bg-white rounded-xl shadow-lg border border-slate-200 px-4 py-3 text-sm font-medium max-w-md"
  >
    <span className={tone === 'success' ? 'text-emerald-600' : 'text-red-600'} aria-hidden="true">
      {tone === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
    </span>
    <span className="text-slate-800">{message}</span>
    <button
      type="button"
      onClick={onClose}
      aria-label="Đóng thông báo"
      className={cls('text-slate-600 hover:text-slate-900 cursor-pointer shrink-0 rounded p-0.5', FOCUS_RING)}
    >
      <X className="w-4 h-4" aria-hidden="true" />
    </button>
  </div>
);

export const Stat: React.FC<{
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: string;
  iconBg?: string;
  hint?: string;
  onClick?: () => void;
}> = ({ label, value, icon, tone = 'text-[#1877F2]', iconBg = 'bg-[#F0F6FF]', hint, onClick }) => {
  const inner = (
    <div className="flex items-center justify-between gap-3 w-full min-w-0">
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {icon && (
          <div
            className={cls(
              'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-150',
              onClick && 'group-hover:scale-105',
              iconBg,
              tone,
            )}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm text-slate-600 font-semibold truncate">{label}</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums leading-tight mt-0.5 break-words">
            {value}
          </div>
          {hint && <div className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">{hint}</div>}
        </div>
      </div>
      {onClick && (
        <ChevronRight
          className="w-5 h-5 text-slate-500 group-hover:text-[#1877F2] group-hover:translate-x-1 transition-all shrink-0"
          aria-hidden="true"
        />
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cls(
          'bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-150 cursor-pointer flex items-center justify-between group text-left w-full h-full min-w-0',
          FOCUS_RING,
        )}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between h-full min-w-0">
      {inner}
    </div>
  );
};

export interface Tv4WelcomeBannerPill {
  icon?: React.ReactNode;
  label: string;
}

export interface Tv4WelcomeBannerProps {
  fullName: string;
  roleLabel: string;
  pills: Tv4WelcomeBannerPill[];
  subtitle?: string;
  profileButtonLabel?: string;
  onViewProfile?: () => void;
}

export const Tv4WelcomeBanner: React.FC<Tv4WelcomeBannerProps> = ({
  fullName,
  roleLabel,
  pills,
  subtitle,
  profileButtonLabel = 'Cập nhật hồ sơ',
  onViewProfile,
}) => {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const todayLabel = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const initial = (fullName || 'S').trim().charAt(0).toUpperCase() || 'S';

  return (
    <section
      aria-label="Thông tin chào mừng"
      className="bg-white rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden"
    >
      <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <div
          className="w-full h-full bg-cover bg-right bg-no-repeat"
          style={{
            backgroundImage: "url('/assets/clean-school-bg.jpg')",
            backgroundPosition: 'right 20% center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 via-30% to-transparent" />
      </div>

      <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 max-w-2xl min-w-0">
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#1877F2] text-white font-black text-2xl sm:text-3xl flex items-center justify-center ring-4 ring-white shadow-md shrink-0 select-none"
            aria-hidden="true"
          >
            {initial}
          </div>

          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-slate-600 text-xs sm:text-sm font-medium leading-none">
              <span className="font-bold text-[#1877F2]">{greeting},</span>
              <span className="text-slate-500" aria-hidden="true">&bull;</span>
              <span className="capitalize">{todayLabel}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {fullName}
            </h1>

            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-600 font-medium">{subtitle}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0F6FF] text-xs font-semibold text-[#1877F2] border border-blue-200/70">
                <span>{roleLabel}</span>
              </span>
              {pills.map((pill, idx) => (
                <span
                  key={`${pill.label}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/70"
                >
                  {pill.icon && <span className="text-slate-600 shrink-0" aria-hidden="true">{pill.icon}</span>}
                  <span>{pill.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {onViewProfile && (
          <div className="shrink-0">
            <SecondaryButton onClick={onViewProfile}>
              <User className="w-4 h-4" aria-hidden="true" />
              <span>{profileButtonLabel}</span>
            </SecondaryButton>
          </div>
        )}
      </div>
    </section>
  );
};

export interface Tv4QuickAction {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  toneClass?: string;
}

export interface Tv4QuickActionsBarProps {
  label?: string;
  actions: Tv4QuickAction[];
  rightSlot?: React.ReactNode;
}

export const Tv4QuickActionsBar: React.FC<Tv4QuickActionsBarProps> = ({
  label = 'Thao tác nhanh:',
  actions,
  rightSlot,
}) => (
  <div className="bg-white rounded-2xl border border-slate-100 shadow-soft-xs p-3 sm:p-4">
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-600 uppercase tracking-wider px-2">
          <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
          <span>{label}</span>
        </div>
        {actions.map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={act.onClick}
            className={cls(
              'px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer',
              act.toneClass || 'text-[#1877F2] bg-[#F0F6FF] border-blue-200/80 hover:bg-blue-100/70',
              FOCUS_RING,
            )}
          >
            <span className="shrink-0" aria-hidden="true">{act.icon}</span>
            <span>{act.label}</span>
          </button>
        ))}
      </div>
      {rightSlot && <div className="flex items-center gap-2 ml-auto">{rightSlot}</div>}
    </div>
  </div>
);

export interface Tv4PriorityItem {
  id: string;
  text: string;
  actionLabel: string;
  onClick: () => void;
  tone: 'amber' | 'rose' | 'blue';
}

export interface Tv4PriorityStripProps {
  title?: string;
  items: Tv4PriorityItem[];
}

export const Tv4PriorityStrip: React.FC<Tv4PriorityStripProps> = ({
  title = 'Việc cần làm ngay',
  items,
}) => {
  if (items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="bg-white rounded-2xl border border-slate-100 shadow-soft-xs p-4 space-y-2.5"
    >
      <div className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
        <Clock className="w-4 h-4 text-[#1877F2]" aria-hidden="true" />
        <span>{title} ({items.length})</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {items.map((item) => {
          const badgeCls =
            item.tone === 'amber'
              ? 'bg-[#FFFBEB] border-amber-200/90 text-amber-900'
              : item.tone === 'rose'
              ? 'bg-rose-50 border-rose-200/90 text-rose-900'
              : 'bg-[#F0F6FF] border-blue-200/90 text-blue-900';
          const btnCls =
            item.tone === 'amber'
              ? 'bg-amber-600 hover:bg-amber-700 text-white focus-visible:outline-amber-700'
              : item.tone === 'rose'
              ? 'bg-rose-600 hover:bg-rose-700 text-white focus-visible:outline-rose-700'
              : 'bg-[#1877F2] hover:bg-[#1465D1] text-white focus-visible:outline-[#1877F2]';

          return (
            <div
              key={item.id}
              className={cls('p-3 rounded-xl border flex items-center justify-between gap-2.5 text-xs', badgeCls)}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                <span className="font-semibold line-clamp-2">{item.text}</span>
              </div>
              <button
                type="button"
                onClick={item.onClick}
                className={cls(
                  'px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                  btnCls,
                )}
              >
                <span>{item.actionLabel}</span>
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export interface PortalTabItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

export const PortalTabBar: React.FC<{
  tabs: PortalTabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  ariaLabel: string;
  idPrefix: string;
  rightSlot?: React.ReactNode;
}> = ({ tabs, activeKey, onChange, ariaLabel, idPrefix, rightSlot }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    updateScroll();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScroll) : null;
    observer?.observe(el);
    window.addEventListener('resize', updateScroll);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScroll);
    };
  }, [updateScroll, tabs.length]);

  useEffect(() => {
    const activeIdx = tabs.findIndex((t) => t.key === activeKey);
    const activeEl = activeIdx >= 0 ? tabRefs.current[activeIdx] : null;
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    updateScroll();
  }, [activeKey, tabs, updateScroll]);

  const scrollTabs = (direction: -1 | 1) => {
    const el = listRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      onChange(tabs[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 border-b border-slate-200">
      <div className="relative min-w-0 flex-1 flex items-center">
        {canScrollLeft && (
          <button
            type="button"
            aria-label="Cuộn tab sang trái"
            onClick={() => scrollTabs(-1)}
            className={cls(
              'shrink-0 mr-1 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-soft-xs cursor-pointer transition-colors',
              FOCUS_RING,
            )}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        <div
          ref={listRef}
          role="tablist"
          aria-label={ariaLabel}
          onScroll={updateScroll}
          className="flex items-center gap-1 overflow-x-auto max-w-full flex-1 min-w-0 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((t, idx) => {
            const selected = activeKey === t.key;
            return (
              <button
                key={t.key}
                ref={(el) => { tabRefs.current[idx] = el; }}
                type="button"
                role="tab"
                id={`${idPrefix}-tab-${t.key}`}
                aria-controls={`${idPrefix}-panel-${t.key}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onClick={(e) => {
                  onChange(t.key);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                className={cls(
                  'relative flex-none flex items-center gap-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2]',
                  selected
                    ? 'border-[#1877F2] text-[#1877F2]'
                    : 'border-transparent text-slate-600 hover:text-slate-900',
                )}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>
        {canScrollRight && (
          <button
            type="button"
            aria-label="Cuộn tab sang phải"
            onClick={() => scrollTabs(1)}
            className={cls(
              'shrink-0 ml-1 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-soft-xs cursor-pointer transition-colors',
              FOCUS_RING,
            )}
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {rightSlot && (
        <div className="shrink-0 flex justify-end pb-1.5 sm:pb-1">
          {rightSlot}
        </div>
      )}
    </div>
  );
};
