import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  XCircle,
  Paperclip,
  Send,
  Trash2,
  ExternalLink,
  MessageSquarePlus,
  AlertTriangle,
  Building2,
  UserCheck,
  Wallet,
  FileBadge2
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import { ProcedureResultCertificateModal } from './ProcedureResultCertificateModal';

export type ProcedureCategory = 'document' | 'leave' | 'exam' | 'grade' | 'fee';
export type StatusGroup = 'pending' | 'approved' | 'rejected';

export interface UnifiedProcedureItem {
  id: string;
  rawId: string;
  code: string;
  category: ProcedureCategory;
  categoryLabel: string;
  title: string;
  summary: string;
  statusGroup: StatusGroup;
  statusTextVi: string;
  createdAt: string;
  responseNote?: string;
  attachmentFileName?: string;
  department: string;
  requiresParentConfirm: boolean;
  parentConfirmed?: boolean;
  parentConfirmedAt?: string;
  feeAmountText?: string;
  sourceRoute: string;
  sourceLabel: string;
}

interface ProcedureDetailModalProps {
  item: UnifiedProcedureItem | null;
  onClose: () => void;
  onCancelled: (itemId: string) => void;
  onNavigate?: (route: string) => void;
}

function formatDateTimeVi(isoString: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const ProcedureDetailModal: React.FC<ProcedureDetailModalProps> = ({
  item,
  onClose,
  onCancelled,
  onNavigate
}) => {
  const [supplementNote, setSupplementNote] = useState('');
  const [supplementFile, setSupplementFile] = useState('');
  const [supplementFileObj, setSupplementFileObj] = useState<File | null>(null);
  const [isAddingSupplement, setIsAddingSupplement] = useState(false);
  const [supplements, setSupplements] = useState<{ note: string; file?: string; url?: string; time: string }[]>([]);
  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    const token = localStorage.getItem('soms_access_token');
    const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
    fetch(`${apiBase}/procedures/${encodeURIComponent(item.id)}/supplements`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => (res.ok ? res.json() : []))
      .then(rows => {
        if (cancelled || !Array.isArray(rows)) return;
        setSupplements(
          rows.map((r: any) => ({
            note: r.note,
            file: r.fileName || undefined,
            url: r.fileUrl || undefined,
            time: r.createdAt || ''
          }))
        );
      })
      .catch(() => {
        if (!cancelled) setSupplements([]);
      });
    setActionMsg(null);
    setConfirmCancel(false);
    return () => {
      cancelled = true;
    };
  }, [item?.id]);

  if (!item) return null;

  const canCancelOnline = true;

  const timelineSteps = [
    {
      key: 'submitted',
      label: 'Học sinh đã gửi hồ sơ',
      desc: `Tiếp nhận vào lúc ${formatDateTimeVi(item.createdAt)}`,
      done: true,
      current: false
    },
    ...(item.requiresParentConfirm
      ? [
          {
            key: 'parent',
            label: item.parentConfirmed ? 'Phụ huynh đã ký xác nhận' : 'Chờ phụ huynh xác nhận',
            desc: item.parentConfirmed
              ? `Đã xác nhận qua cổng Phụ huynh${item.parentConfirmedAt ? ` (${item.parentConfirmedAt})` : ''}`
              : 'Phụ huynh có thể vào mục "Thủ tục & Xác nhận" trên cổng Phụ huynh để ký xác nhận',
            done: Boolean(item.parentConfirmed) || item.statusGroup !== 'pending',
            current: item.statusGroup === 'pending' && !item.parentConfirmed
          }
        ]
      : []),
    {
      key: 'reviewing',
      label: `Bộ phận thụ lý: ${item.department}`,
      desc:
        item.statusGroup === 'pending'
          ? 'Đang kiểm tra nội dung, minh chứng và đối chiếu quy định'
          : 'Đã hoàn tất bước thẩm định hồ sơ',
      done: item.statusGroup !== 'pending',
      current: item.statusGroup === 'pending' && (!item.requiresParentConfirm || Boolean(item.parentConfirmed))
    },
    {
      key: 'result',
      label:
        item.statusGroup === 'rejected'
          ? 'Từ chối / Không đạt yêu cầu'
          : item.statusGroup === 'approved'
          ? 'Đã duyệt & Hoàn tất'
          : 'Trả kết quả xử lý',
      desc:
        item.responseNote ||
        (item.statusGroup === 'pending'
          ? 'Chờ cập nhật kết quả cuối cùng'
          : 'Hồ sơ đã được cập nhật trạng thái cuối cùng'),
      done: item.statusGroup !== 'pending',
      current: false
    }
  ];

  const handleAddSupplement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplementNote.trim() && !supplementFileObj) return;
    setIsAddingSupplement(true);
    setActionMsg(null);
    try {
      let uploadedUrl: string | undefined;
      let uploadedName = supplementFile || undefined;
      if (supplementFileObj) {
        const uploaded = await studentApi.uploadFile(supplementFileObj, 'general');
        uploadedUrl = uploaded.url;
        uploadedName = uploaded.fileName || supplementFileObj.name;
      }
      const token = localStorage.getItem('soms_access_token');
      const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
      const saveRes = await fetch(`${apiBase}/procedures/${encodeURIComponent(item.id)}/supplements`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          note: supplementNote.trim() || 'Bổ sung tệp minh chứng',
          fileName: uploadedName,
          fileUrl: uploadedUrl
        })
      });
      const saved = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        throw new Error(saved.error || `Không thể lưu bổ sung (${saveRes.status})`);
      }
      const nextEntry = {
        note: saved.note || supplementNote.trim() || 'Bổ sung tệp minh chứng',
        file: saved.fileName || uploadedName,
        url: saved.fileUrl || uploadedUrl,
        time: saved.createdAt || new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      };
      setSupplements(prev => [nextEntry, ...prev]);
      setSupplementNote('');
      setSupplementFile('');
      setSupplementFileObj(null);
      setActionMsg(uploadedUrl ? 'Đã tải lên tệp minh chứng và lưu bổ sung vào cơ sở dữ liệu.' : 'Đã lưu thông tin bổ sung vào cơ sở dữ liệu.');
    } catch (err: any) {
      setActionMsg(err?.message || 'Không thể tải tệp đính kèm lên lúc này. Vui lòng thử lại.');
    } finally {
      setIsAddingSupplement(false);
    }
  };

  const handleCancelProcedure = async () => {
    if (!canCancelOnline) {
      setActionMsg('Loại thủ tục này chưa hỗ trợ rút đơn tự động. Vui lòng liên hệ GVCN hoặc Phòng Giáo vụ.');
      setConfirmCancel(false);
      return;
    }
    setIsCancelling(true);
    setActionMsg(null);
    try {
      const token = localStorage.getItem('soms_access_token');
      const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/procedures/${encodeURIComponent(item.category)}/${encodeURIComponent(item.rawId)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || payload.message || `Không thể hủy hồ sơ (${res.status})`);
      }
      onCancelled(item.id);
      onClose();
    } catch (err: any) {
      setActionMsg(err?.message || 'Không thể hủy đơn lúc này. Vui lòng thử lại.');
    } finally {
      setIsCancelling(false);
      setConfirmCancel(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-slate-50/70">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-700">
                {item.categoryLabel}
              </span>
              <span className="text-xs font-mono text-slate-400">#{item.code}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  item.statusGroup === 'approved'
                    ? 'bg-emerald-100 text-emerald-700'
                    : item.statusGroup === 'rejected'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {item.statusGroup === 'approved' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : item.statusGroup === 'rejected' ? (
                  <XCircle className="w-3 h-3" />
                ) : (
                  <Clock className="w-3 h-3" />
                )}
                {item.statusTextVi}
              </span>
            </div>
            <h3 className="font-bold text-slate-900 text-base truncate">{item.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Summary + Multi-role Metadata */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2.5">
            <div className="text-xs font-bold text-slate-700">Nội dung hồ sơ &amp; Luồng liên thông</div>
            <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Bộ phận: {item.department}</span>
              </span>
              {item.requiresParentConfirm && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                    item.parentConfirmed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {item.parentConfirmed ? 'Phụ huynh đã xác nhận' : 'Cần phụ huynh xác nhận'}
                  </span>
                </span>
              )}
              {item.feeAmountText && (
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) {
                      onClose();
                      onNavigate('/student/fees');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>{item.feeAmountText}</span>
                </button>
              )}
            </div>
            {item.attachmentFileName && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700">
                <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                <span>Tệp đính kèm: {item.attachmentFileName}</span>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Tiến độ xử lý hồ sơ
            </div>
            <div className="space-y-3 pl-2">
              {timelineSteps.map((step, idx) => (
                <div key={step.key} className="flex items-start gap-3 relative">
                  {idx < timelineSteps.length - 1 && (
                    <div
                      className={`absolute left-[11px] top-6 bottom-[-12px] w-0.5 ${
                        step.done ? 'bg-emerald-300' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 z-10 text-xs font-bold ${
                      step.done
                        ? 'bg-emerald-500 text-white'
                        : step.current
                        ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {step.done ? '✓' : idx + 1}
                  </div>
                  <div className="pb-1">
                    <div
                      className={`text-xs font-bold ${
                        step.current ? 'text-blue-700' : step.done ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Supplements history */}
          {supplements.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">Thông tin bổ sung đã gửi</div>
              {supplements.map((s, i) => (
                <div key={i} className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-blue-700 font-semibold">
                    <span>Học sinh bổ sung</span>
                    <span>{s.time}</span>
                  </div>
                  <p className="text-slate-700">{s.note}</p>
                  {s.file && (
                    s.url ? (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline font-medium"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{s.file}</span>
                      </a>
                    ) : (
                      <div className="inline-flex items-center gap-1 text-[11px] text-blue-600 font-medium">
                        <Paperclip className="w-3 h-3" />
                        <span>{s.file}</span>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Supplement Form when pending */}
          {item.statusGroup === 'pending' && (
            <form onSubmit={handleAddSupplement} className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <MessageSquarePlus className="w-4 h-4 text-blue-600" />
                <span>Bổ sung minh chứng hoặc ghi chú thêm</span>
              </div>
              <textarea
                rows={2}
                value={supplementNote}
                onChange={(e) => setSupplementNote(e.target.value)}
                placeholder="Nhập thông tin bổ sung cho GVCN / Phòng ban..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{supplementFile || 'Đính kèm thêm tệp'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setSupplementFileObj(f);
                        setSupplementFile(f.name);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  disabled={isAddingSupplement}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isAddingSupplement ? 'Đang gửi...' : 'Gửi bổ sung'}</span>
                </button>
              </div>
            </form>
          )}

          {actionMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              {actionMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {item.statusGroup === 'pending' && canCancelOnline && !confirmCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hủy / Rút đơn</span>
              </button>
            )}
            {item.statusGroup === 'pending' && !canCancelOnline && (
              <span className="text-[11px] text-slate-500 italic">
                Liên hệ GVCN / Văn phòng nếu cần rút hồ sơ này
              </span>
            )}

            {confirmCancel && (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-xs font-semibold text-rose-700">Xác nhận rút đơn?</span>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleCancelProcedure}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer"
                >
                  {isCancelling ? 'Đang hủy...' : 'Đồng ý'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:underline cursor-pointer"
                >
                  Không
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {item.statusGroup === 'approved' && (
              <button
                type="button"
                onClick={() => setShowCertificate(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                <FileBadge2 className="w-3.5 h-3.5" />
                <span>Phiếu kết quả &amp; QR</span>
              </button>
            )}
            {onNavigate && item.sourceRoute !== '/student/procedures' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate(item.sourceRoute);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <span>Mở {item.sourceLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      <ProcedureResultCertificateModal
        item={showCertificate ? item : null}
        onClose={() => setShowCertificate(false)}
      />
    </div>
  );
};
