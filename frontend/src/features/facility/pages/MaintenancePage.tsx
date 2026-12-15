import React, { useState, useEffect, useMemo } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  facilityApi, Maintenance, Handler, Asset,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtDate, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

type MaintFilter = 'all' | 'due' | 'planned' | 'in_progress' | 'done';

const MAINT_FILTERS: { key: MaintFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'due', label: 'Đến hạn / Quá hạn' },
  { key: 'planned', label: 'Đã lên lịch' },
  { key: 'in_progress', label: 'Đang thực hiện' },
  { key: 'done', label: 'Hoàn thành' },
];

const getLocalDateKey = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDueState = (m: Maintenance, todayKey: string): 'overdue' | 'due_today' | null => {
  if (m.status === 'done' || m.status === 'cancelled' || !m.scheduledFor) return null;
  const dateKey = String(m.scheduledFor).slice(0, 10);
  if (!dateKey) return null;
  if (dateKey < todayKey) return 'overdue';
  if (dateKey === todayKey) return 'due_today';
  return null;
};

export const MaintenancePage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManageRepairs = hasPermission('repairs.manage');

  const [list, setList] = useState<Maintenance[]>([]);
  const [handlers, setHandlers] = useState<Handler[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [statusFilter, setStatusFilter] = useState<MaintFilter>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [assetId, setAssetId] = useState('');
  const [title, setTitle] = useState('');
  const [maintenanceDate, setMaintenanceDate] = useState('');
  const [repeatMonths, setRepeatMonths] = useState('0');

  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedMaint, setSelectedMaint] = useState<Maintenance | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');

  const [resultOpen, setResultOpen] = useState(false);
  const [resultText, setResultText] = useState('');
  const [cost, setCost] = useState('0');
  const [resCondition, setResCondition] = useState('Đã bảo dưỡng định kỳ, thiết bị vận hành tốt');
  const [resStatus, setResStatus] = useState('working');
  const [scheduleError, setScheduleError] = useState('');
  const [assignError, setAssignError] = useState('');
  const [resultError, setResultError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [maints, hnds, asts] = await Promise.all([
        facilityApi.getMaintenance(),
        facilityApi.getHandlers(),
        facilityApi.getAssets(),
      ]);
      setList(maints);
      setHandlers(hnds);
      setAssets(asts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không thể tải lịch bảo trì.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const todayKey = getLocalDateKey();

  const counts = useMemo(() => {
    const out = { all: list.length, due: 0, planned: 0, in_progress: 0, done: 0 };
    for (const m of list) {
      if (getDueState(m, todayKey)) out.due++;
      if (m.status === 'planned') out.planned++;
      else if (m.status === 'in_progress') out.in_progress++;
      else if (m.status === 'done') out.done++;
    }
    return out;
  }, [list, todayKey]);

  const filteredList = useMemo(() => {
    if (statusFilter === 'all') return list;
    if (statusFilter === 'due') return list.filter((m) => getDueState(m, todayKey) !== null);
    return list.filter((m) => m.status === statusFilter);
  }, [list, statusFilter, todayKey]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId) {
      setScheduleError('Vui lòng chọn thiết bị.');
      return;
    }
    if (!title.trim()) {
      setScheduleError('Vui lòng nhập tiêu đề bảo trì.');
      return;
    }
    if (!maintenanceDate) {
      setScheduleError('Vui lòng chọn ngày bảo trì.');
      return;
    }
    setScheduleError('');
    setSaving(true);
    try {
      await facilityApi.createMaintenance({
        assetId,
        title: title.trim(),
        maintenanceDate,
        repeatIntervalMonths: Number(repeatMonths) > 0 ? Number(repeatMonths) : undefined,
      });
      setScheduleOpen(false);
      setAssetId('');
      setTitle('');
      setMaintenanceDate('');
      setRepeatMonths('0');
      await load();
      showToast('Đã tạo lịch bảo trì định kỳ thành công.');
    } catch (e: unknown) {
      setScheduleError(e instanceof Error ? e.message : 'Lập lịch bảo trì thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaint || !selectedStaffId) {
      setAssignError('Vui lòng chọn nhân sự.');
      return;
    }
    setAssignError('');
    setSaving(true);
    try {
      await facilityApi.assignMaintenanceHandler(selectedMaint.id, {
        staffId: selectedStaffId,
        note: assignNote.trim() || undefined,
      });
      setAssignOpen(false);
      setSelectedMaint(null);
      setSelectedStaffId('');
      setAssignNote('');
      await load();
      showToast('Đã phân công nhân sự bảo trì.');
    } catch (e: unknown) {
      setAssignError(e instanceof Error ? e.message : 'Phân công nhân sự thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaint || !resultText.trim()) {
      setResultError('Vui lòng nhập kết quả bảo trì.');
      return;
    }
    const parsedCost = Number(cost || 0);
    if (isNaN(parsedCost) || parsedCost < 0) {
      setResultError('Chi phí bảo trì không được âm.');
      return;
    }
    setResultError('');
    setSaving(true);
    try {
      await facilityApi.setMaintenanceResult(selectedMaint.id, {
        result: resultText.trim(),
        cost: parsedCost,
        condition: resCondition.trim(),
        status: resStatus,
      });
      setResultOpen(false);
      setSelectedMaint(null);
      setResultText('');
      setCost('0');
      await load();
      showToast('Đã ghi nhận kết quả bảo trì thành công.');
    } catch (e: unknown) {
      setResultError(e instanceof Error ? e.message : 'Ghi nhận kết quả bảo trì thất bại.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading text="Đang tải lịch bảo trì định kỳ..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader
        icon={<CalendarClock className="w-6 h-6" />}
        title="Lập lịch & Bảo trì Định kỳ"
        subtitle="Quản lý kế hoạch bảo dưỡng định kỳ, phân công nhân sự và ghi nhận kết quả"
        action={
          canManageRepairs && (
            <PrimaryButton onClick={() => { setScheduleError(''); setScheduleOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Lập lịch bảo trì
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      {counts.due > 0 && statusFilter !== 'due' && (
        <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-900">
          <span>
            Có <strong className="font-bold tabular-nums">{counts.due}</strong> lịch bảo trì đến hạn hoặc quá hạn cần xử lý.
          </span>
          <SecondaryButton size="sm" onClick={() => setStatusFilter('due')}>
            Xem lịch đến hạn
          </SecondaryButton>
        </div>
      )}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc lịch bảo trì">
            {MAINT_FILTERS.map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2] ${
                    active
                      ? 'bg-[#1877F2] text-white border-[#1877F2]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label} ({counts[opt.key]})
                </button>
              );
            })}
          </div>
          <p className="text-xs font-medium text-slate-600 tabular-nums">
            Hiển thị {filteredList.length} / {list.length} lịch
          </p>
        </div>
        {list.length === 0 ? (
          <Empty text="Chưa có lịch bảo trì định kỳ nào." hint="Nhấn 'Lập lịch bảo trì' để lên kế hoạch kiểm tra thiết bị một lần hoặc theo chu kỳ." />
        ) : filteredList.length === 0 ? (
          <Empty
            text="Không có lịch bảo trì phù hợp bộ lọc."
            hint="Hãy chọn trạng thái khác hoặc xem tất cả lịch bảo trì."
            action={<SecondaryButton size="sm" onClick={() => setStatusFilter('all')}>Xem tất cả</SecondaryButton>}
          />
        ) : (
          <TableWrap label="Danh sách lịch bảo trì định kỳ">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Tiêu đề bảo trì</Th>
                  <Th>Thiết bị</Th>
                  <Th>Người phụ trách</Th>
                  <Th>Ngày bảo trì</Th>
                  <Th>Chu kỳ lặp</Th>
                  <Th>Trạng thái</Th>
                  <Th>Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {filteredList.map((m) => {
                  const isOpen = m.status !== 'done' && m.status !== 'cancelled';
                  const dueState = getDueState(m, todayKey);
                  const rowTone = dueState === 'overdue'
                    ? 'bg-red-50/40 hover:bg-red-50/70'
                    : dueState === 'due_today'
                      ? 'bg-amber-50/40 hover:bg-amber-50/70'
                      : 'hover:bg-slate-50';
                  return (
                    <tr key={m.id} className={rowTone}>
                      <Td className="font-semibold text-slate-900">{m.title}</Td>
                      <Td className="text-xs text-slate-600">{m.assetCode ? `${m.assetCode} - ${m.assetName}` : (m.assetName || 'Thiết bị')}</Td>
                      <Td className="text-xs text-slate-600">{m.handlerName || 'Chưa phân công'}</Td>
                      <Td className="tabular-nums">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{m.scheduledFor ? fmtDate(m.scheduledFor) : '-'}</span>
                          {dueState === 'overdue' && <Badge tone="red">Quá hạn</Badge>}
                          {dueState === 'due_today' && <Badge tone="amber">Đến hạn</Badge>}
                        </div>
                      </Td>
                      <Td className="text-xs text-slate-600">
                        {m.repeatIntervalMonths ? `${m.repeatIntervalMonths} tháng/lần` : 'Một lần'}
                      </Td>
                      <Td>
                        <Badge tone={statusTone(m.status)}>{statusLabel(m.status)}</Badge>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-1.5">
                          {canManageRepairs && isOpen && (
                            <>
                              <SecondaryButton
                                size="sm"
                                onClick={() => {
                                  setSelectedMaint(m);
                                  setAssignError('');
                                  setAssignOpen(true);
                                }}
                              >
                                Phân công
                              </SecondaryButton>
                              {Boolean(m.handlerName) && (
                                <SecondaryButton
                                  size="sm"
                                  onClick={() => {
                                    setSelectedMaint(m);
                                    setResultError('');
                                    setResultOpen(true);
                                  }}
                                >
                                  Kết quả
                                </SecondaryButton>
                              )}
                            </>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal title="Lập lịch bảo trì định kỳ" onClose={() => setScheduleOpen(false)} open={scheduleOpen}>
        <form noValidate onSubmit={handleSchedule} className="space-y-4">
          {scheduleError && <ErrorBox message={scheduleError} />}
          <Field label="Thiết bị cần bảo trì" required>
            <Select value={assetId} onChange={(e) => setAssetId(e.target.value)} required>
              <option value="">Chọn thiết bị</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name} ({a.category})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tiêu đề kế hoạch" required>
            <Input
              required
              placeholder="VD: Bảo dưỡng hệ thống điều hòa khối nhà A..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Ngày thực hiện" required>
            <Input
              type="date"
              required
              value={maintenanceDate}
              onChange={(e) => setMaintenanceDate(e.target.value)}
            />
          </Field>
          <Field label="Chu kỳ lặp lại (tháng)">
            <Select value={repeatMonths} onChange={(e) => setRepeatMonths(e.target.value)}>
              <option value="0">Không lặp lại (Chỉ một lần)</option>
              <option value="1">Hàng tháng (1 tháng)</option>
              <option value="3">Hàng quý (3 tháng)</option>
              <option value="6">Mỗi nửa năm (6 tháng)</option>
              <option value="12">Hàng năm (12 tháng)</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setScheduleOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu lịch bảo trì'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Phân công nhân sự bảo trì" onClose={() => setAssignOpen(false)} open={assignOpen}>
        <form noValidate onSubmit={handleAssign} className="space-y-4">
          {assignError && <ErrorBox message={assignError} />}
          <Field label="Nhân sự thực hiện" required>
            <Select value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)} required>
              <option value="">Chọn nhân sự CSVC</option>
              {handlers.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.code} - {h.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ghi chú công việc">
            <Textarea
              placeholder="Nội dung cần kiểm tra bảo dưỡng cụ thể..."
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setAssignOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang phân công...' : 'Phân công'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Ghi nhận kết quả bảo trì" onClose={() => setResultOpen(false)} open={resultOpen}>
        <form noValidate onSubmit={handleResult} className="space-y-4">
          {resultError && <ErrorBox message={resultError} />}
          <Field label="Kết quả bảo trì" required>
            <Textarea
              required
              placeholder="VD: Đã vệ sinh lưới lọc bụi, bổ sung gas và kiểm tra mạch điện hoạt động bình thường..."
              value={resultText}
              onChange={(e) => setResultText(e.target.value)}
            />
          </Field>
          <Field label="Chi phí bảo trì (VNĐ)">
            <Input
              type="number"
              min="0"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </Field>
          <Field label="Tình trạng thiết bị" required>
            <Input
              required
              value={resCondition}
              onChange={(e) => setResCondition(e.target.value)}
            />
          </Field>
          <Field label="Trạng thái cập nhật" required>
            <Select value={resStatus} onChange={(e) => setResStatus(e.target.value)}>
              <option value="working">Hoạt động tốt</option>
              <option value="maintenance">Cần theo dõi thêm</option>
              <option value="damaged">Phát hiện hỏng hóc</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setResultOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu kết quả'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
