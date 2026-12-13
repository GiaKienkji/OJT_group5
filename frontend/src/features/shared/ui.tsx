import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';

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
  navy: 'bg-blue-50 text-[#0B4F8A]',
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

export const PageHeader: React.FC<{ title: string; subtitle?: string; action?: React.ReactNode }> = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
    <div>
      <h2 className="text-xl font-extrabold text-slate-900">{title}</h2>
      {subtitle && <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

type ButtonExtra = { size?: 'sm' | 'md' };

const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4F8A]';

export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonExtra> = ({ size, type = 'button', ...props }) => (
  <button
    {...props}
    type={type}
    className={cls(
      size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 min-h-[38px] text-sm',
      'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B4F8A] text-white font-semibold',
      'hover:bg-[#0a4481] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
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
        'focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/30 placeholder:text-slate-500',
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
        'focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/30',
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
        'focus:border-[#0B4F8A] focus:ring-2 focus:ring-[#0B4F8A]/30 placeholder:text-slate-500',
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
            <h2 id={titleId} className="text-base font-bold text-slate-900">{title}</h2>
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
  <div className={cls('bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden', className)}>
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
  <div role="status" aria-live="polite" className="py-5 px-1 space-y-3">
    <p className="text-sm font-medium text-slate-600">{text}</p>
    <div aria-hidden="true" className="space-y-2.5">
      <div className="h-4 w-2/5 rounded-lg bg-slate-200/75 skeleton-shimmer" />
      <div className="h-10 w-full rounded-xl bg-slate-200/65 skeleton-shimmer" />
      <div className="h-10 w-full rounded-xl bg-slate-200/65 skeleton-shimmer" />
      <div className="h-10 w-4/5 rounded-xl bg-slate-200/65 skeleton-shimmer" />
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

export const Stat: React.FC<{ label: string; value: React.ReactNode; icon?: React.ReactNode; tone?: string }> = ({ label, value, icon, tone = 'text-[#0B4F8A]' }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3 h-full min-w-0">
    <div className="flex items-start justify-between gap-3">
      <div className="text-xs font-semibold text-slate-600 leading-snug">{label}</div>
      {icon && (
        <div className={cls('w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0', tone)} aria-hidden="true">
          {icon}
        </div>
      )}
    </div>
    <div className="text-xl 2xl:text-2xl font-bold tracking-tight text-slate-900 tabular-nums leading-tight break-words">
      {value}
    </div>
  </div>
);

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
              'shrink-0 mr-1 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs cursor-pointer transition-colors',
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
                  'relative flex-none flex items-center gap-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B4F8A]',
                  selected
                    ? 'border-[#0B4F8A] text-[#0B4F8A]'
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
              'shrink-0 ml-1 p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs cursor-pointer transition-colors',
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