import React, { useState, useEffect, useRef } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  facilityApi, Incident, RepairRequest, Handler, Asset,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, CardHeader, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, auditOperationLabel, fmtDate, fmtDateTime, fmtMoney, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const IncidentsAndRepairsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManageRepairs = hasPermission('repairs.manage');
  const canSubmit = hasPermission('workflow.submit');

  const [activeTab, setActiveTab] = useState<'incidents' | 'repairs' | 'history'>('incidents');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [repairHistory, setRepairHistory] = useState<RepairRequest[]>([]);
  const [historyAssetId, setHistoryAssetId] = useState('');
  const [handlers, setHandlers] = useState<Handler[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { toast, showToast, clearToast } = useToast();

  const [reportOpen, setReportOpen] = useState(false);
  const [reportAssetId, setReportAssetId] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportSeverity, setReportSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  const [severityOpen, setSeverityOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [newSeverity, setNewSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  const [repairOpen, setRepairOpen] = useState(false);
  const [repairTitle, setRepairTitle] = useState('');
  const [repairSchedule, setRepairSchedule] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');

  const [progressOpen, setProgressOpen] = useState(false);
  const [progressNote, setProgressNote] = useState('');

  const [resultOpen, setResultOpen] = useState(false);
  const [workResult, setWorkResult] = useState('');
  const [cost, setCost] = useState('0');
  const [resCondition, setResCondition] = useState('Đã sửa xong, hoạt động tốt');
  const [resStatus, setResStatus] = useState('working');

  const [historyModalRepair, setHistoryModalRepair] = useState<RepairRequest | null>(null);
  const [reportError, setReportError] = useState('');
  const [severityError, setSeverityError] = useState('');
  const [repairError, setRepairError] = useState('');
  const [assignError, setAssignError] = useState('');
  const [progressError, setProgressError] = useState('');
  const [resultError, setResultError] = useState('');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const load = async () => {
    if (!canManageRepairs && !canSubmit) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [incs, reps, hist, hnds, asts] = await Promise.all([
        canManageRepairs ? facilityApi.getIncidents() : Promise.resolve([] as Incident[]),
        canManageRepairs ? facilityApi.getRepairRequests() : Promise.resolve([] as RepairRequest[]),
        canManageRepairs ? facilityApi.getRepairHistory(historyAssetId ? { assetId: historyAssetId } : undefined) : Promise.resolve([] as RepairRequest[]),
        canManageRepairs ? facilityApi.getHandlers() : Promise.resolve([] as Handler[]),
        facilityApi.getAssets(),
      ]);
      setIncidents(incs);
      setRepairs(reps);
      setRepairHistory(hist);
      setHandlers(hnds);
      setAssets(asts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không thể tải dữ liệu sự cố & sửa chữa.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!canManageRepairs) return;
    facilityApi
      .getRepairHistory(historyAssetId ? { assetId: historyAssetId } : undefined)
      .then(setRepairHistory)
      .catch(() => {});
  }, [historyAssetId]);

  const handleReportIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportAssetId) {
      setReportError('Vui lòng chọn thiết bị.');
      return;
    }
    if (!reportDesc.trim()) {
      setReportError('Vui lòng mô tả sự cố.');
      return;
    }
    setReportError('');
    setSubmitting(true);
    try {
      await facilityApi.createIncident({
        assetId: reportAssetId,
        description: reportDesc.trim(),
        severity: reportSeverity,
      });
      setReportOpen(false);
      setReportAssetId('');
      setReportDesc('');
      setReportSeverity('medium');
      await load();
      showToast('Đã tiếp nhận báo cáo sự cố thành công.');
    } catch (e: unknown) {
      setReportError(e instanceof Error ? e.message : 'Báo cáo sự cố thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeSeverity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    setSeverityError('');
    setSubmitting(true);
    try {
      await facilityApi.setIncidentSeverity(selectedIncident.id, { severity: newSeverity });
      setSeverityOpen(false);
      setSelectedIncident(null);
      setSeverityError('');
      await load();
      showToast('Đã cập nhật mức độ sự cố.');
    } catch (e: unknown) {
      setSeverityError(e instanceof Error ? e.message : 'Cập nhật mức độ thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident) return;
    if (!repairTitle.trim()) {
      setRepairError('Vui lòng nhập tiêu đề phiếu sửa chữa.');
      return;
    }
    setRepairError('');
    setSubmitting(true);
    try {
      await facilityApi.createRepairRequest({
        incidentId: selectedIncident.id,
        title: repairTitle.trim(),
        scheduledFor: repairSchedule || undefined,
      });
      setRepairOpen(false);
      setSelectedIncident(null);
      setRepairTitle('');
      setRepairSchedule('');
      await load();
      setActiveTab('repairs');
      showToast('Đã lập phiếu sửa chữa thành công.');
    } catch (e: unknown) {
      setRepairError(e instanceof Error ? e.message : 'Tạo phiếu sửa chữa thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepair || !selectedStaffId) {
      setAssignError('Vui lòng chọn nhân sự thực hiện.');
      return;
    }
    setAssignError('');
    setSubmitting(true);
    try {
      await facilityApi.assignRepairHandler(selectedRepair.id, {
        staffId: selectedStaffId,
        note: assignNote.trim() || undefined,
      });
      setAssignOpen(false);
      setSelectedRepair(null);
      setSelectedStaffId('');
      setAssignNote('');
      await load();
      showToast('Đã phân công nhân sự xử lý.');
    } catch (e: unknown) {
      setAssignError(e instanceof Error ? e.message : 'Phân công nhân sự thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepair || !progressNote.trim()) {
      setProgressError('Vui lòng nhập tiến độ xử lý.');
      return;
    }
    setProgressError('');
    setSubmitting(true);
    try {
      await facilityApi.addRepairProgress(selectedRepair.id, { progressNote: progressNote.trim() });
      setProgressOpen(false);
      setSelectedRepair(null);
      setProgressNote('');
      await load();
      showToast('Đã cập nhật tiến độ xử lý.');
    } catch (e: unknown) {
      setProgressError(e instanceof Error ? e.message : 'Cập nhật tiến độ thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepair || !workResult.trim()) {
      setResultError('Vui lòng nhập kết quả xử lý.');
      return;
    }
    const parsedCost = Number(cost || 0);
    if (isNaN(parsedCost) || parsedCost < 0) {
      setResultError('Chi phí sửa chữa không được âm.');
      return;
    }
    setResultError('');
    setSubmitting(true);
    try {
      await facilityApi.setRepairResult(selectedRepair.id, {
        result: workResult.trim(),
        cost: parsedCost,
        condition: resCondition.trim(),
        status: resStatus,
      });
      setResultOpen(false);
      setSelectedRepair(null);
      setWorkResult('');
      setCost('0');
      await load();
      showToast('Đã ghi nhận kết quả sửa chữa.');
    } catch (e: unknown) {
      setResultError(e instanceof Error ? e.message : 'Ghi nhận kết quả thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (r: RepairRequest) => {
    setSubmitting(true);
    try {
      await facilityApi.completeRepairRequest(r.id);
      await load();
      showToast('Đã xác nhận hoàn thành sửa chữa.');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Xác nhận hoàn thành thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canManageRepairs && !canSubmit) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập chức năng sự cố & sửa chữa.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải sự cố & sửa chữa CSVC..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const subTabs: { key: 'incidents' | 'repairs' | 'history'; label: string }[] = canManageRepairs
    ? [
        { key: 'incidents', label: `Danh sách Sự cố (${incidents.length})` },
        { key: 'repairs', label: `Phiếu Sửa chữa (${repairs.length})` },
        { key: 'history', label: `Lịch sử sửa chữa (${repairHistory.length})` },
      ]
    : [{ key: 'incidents', label: 'Báo cáo sự cố' }];

  const handleTabKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % subTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + subTabs.length) % subTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = subTabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      setActiveTab(subTabs[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div>
      <PageHeader
        icon={<Wrench className="w-6 h-6" />}
        title="Quản lý Sự cố & Sửa chữa"
        subtitle="Tiếp nhận báo cáo sự cố, phân loại, lập phiếu sửa chữa và theo dõi kết quả"
        action={
          canSubmit && (
            <PrimaryButton onClick={() => { setReportError(''); setReportOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Báo cáo sự cố
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <div role="tablist" aria-label="Quản lý sự cố và sửa chữa" className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 mb-6">
        {subTabs.map((t, idx) => {
          const selected = activeTab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => { tabRefs.current[idx] = el; }}
              type="button"
              role="tab"
              id={`ir-tab-${t.key}`}
              aria-controls={`ir-panel-${t.key}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onKeyDown={(e) => handleTabKeyDown(idx, e)}
              onClick={() => setActiveTab(t.key)}
              className={`flex-none px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2] ${
                selected
                  ? 'border-[#1877F2] text-[#1877F2]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`ir-panel-${activeTab}`} aria-labelledby={`ir-tab-${activeTab}`}>
      {activeTab === 'incidents' ? (
        <Card>
          <CardHeader title="Báo cáo sự cố thiết bị" />
          {!canManageRepairs ? (
            <Empty
              text="Bạn có thể gửi báo cáo sự cố thiết bị mới bằng nút 'Báo cáo sự cố'."
              hint="Danh sách điều phối và tiếp nhận xử lý toàn trường hiển thị cho nhân viên sửa chữa CSVC."
            />
          ) : incidents.length === 0 ? (
            <Empty text="Chưa có sự cố nào được ghi nhận." hint="Nhấn 'Báo cáo sự cố' để tiếp nhận thiết bị hỏng hóc cần kiểm tra." />
          ) : (
            <TableWrap label="Danh sách báo cáo sự cố thiết bị">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Thiết bị</Th>
                    <Th>Mô tả sự cố</Th>
                    <Th>Người báo</Th>
                    <Th>Mức độ</Th>
                    <Th>Trạng thái</Th>
                    <Th>Phiếu sửa &amp; Phụ trách</Th>
                    <Th>Thời gian</Th>
                    <Th>Thao tác</Th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => {
                    const hasLinkedRepair = Boolean(inc.repairId || inc.repairTitle || inc.repairStatus);
                    const canClassify = inc.status !== 'resolved' && inc.status !== 'closed';
                    const canCreateRepair = inc.status === 'open' && (!inc.repairId || inc.repairStatus === 'cancelled');
                    return (
                      <tr key={inc.id} className="hover:bg-slate-50">
                        <Td className="font-semibold text-slate-900">
                          {inc.assetCode} - {inc.assetName}
                        </Td>
                        <Td>{inc.description}</Td>
                        <Td className="text-xs text-slate-600">{inc.reporterName || '-'}</Td>
                        <Td>
                          <Badge tone={statusTone(inc.priority)}>{statusLabel(inc.priority)}</Badge>
                        </Td>
                        <Td>
                          <Badge tone={statusTone(inc.status)}>{statusLabel(inc.status)}</Badge>
                        </Td>
                        <Td>
                          {hasLinkedRepair ? (
                            <div className="space-y-1 text-xs">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-slate-900">{inc.repairTitle || 'Phiếu sửa chữa'}</span>
                                {inc.repairStatus && (
                                  <Badge tone={statusTone(inc.repairStatus)}>{statusLabel(inc.repairStatus)}</Badge>
                                )}
                              </div>
                              <div className="text-slate-600">
                                Phụ trách: <span className="font-medium text-slate-800">{inc.handlerName || 'Chưa phân công'}</span>
                              </div>
                              {inc.repairResult && (
                                <div className="text-slate-600">KQ: {inc.repairResult}</div>
                              )}
                              {inc.repairCompletedAt && (
                                <div className="text-slate-600 tabular-nums">Hoàn tất: {fmtDateTime(inc.repairCompletedAt)}</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-600">Chưa lập phiếu</span>
                          )}
                        </Td>
                        <Td className="text-xs text-slate-600 tabular-nums">{fmtDateTime(inc.reportedAt)}</Td>
                        <Td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canManageRepairs && (
                              <>
                                {canClassify && (
                                  <SecondaryButton
                                    size="sm"
                                    onClick={() => {
                                      setSelectedIncident(inc);
                                      setNewSeverity(inc.priority);
                                      setSeverityError('');
                                      setSeverityOpen(true);
                                    }}
                                  >
                                    Phân loại
                                  </SecondaryButton>
                                )}
                                {canCreateRepair && (
                                  <PrimaryButton
                                    size="sm"
                                    onClick={() => {
                                      setSelectedIncident(inc);
                                      setRepairTitle(`Sửa chữa sự cố: ${inc.description}`);
                                      setRepairError('');
                                      setRepairOpen(true);
                                    }}
                                  >
                                    Lập phiếu sửa
                                  </PrimaryButton>
                                )}
                                {inc.repairId && (
                                  <SecondaryButton size="sm" onClick={() => setActiveTab('repairs')}>
                                    Xem phiếu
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
      ) : activeTab === 'repairs' ? (
        <Card>
          <CardHeader title="Danh sách phiếu sửa chữa thiết bị" />
          {repairs.length === 0 ? (
            <Empty text="Chưa có phiếu sửa chữa nào." hint="Từ một sự cố đang mở, nhấn 'Lập phiếu sửa' để phân công kỹ thuật viên xử lý." />
          ) : (
            <TableWrap label="Danh sách phiếu sửa chữa thiết bị">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Tiêu đề</Th>
                    <Th>Thiết bị</Th>
                    <Th>Người xử lý</Th>
                    <Th>Lịch hẹn</Th>
                    <Th>Trạng thái</Th>
                    <Th>Kết quả / Tình trạng</Th>
                    <Th>Thao tác</Th>
                  </tr>
                </thead>
                <tbody>
                  {repairs.map((r) => {
                    const isOpen = r.status !== 'done' && r.status !== 'cancelled';
                    const hasHandler = Boolean(r.handlerName);
                    const hasResult = Boolean(r.resultCondition || r.resultStatus);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <Td className="font-semibold text-slate-900">{r.title}</Td>
                        <Td className="text-xs text-slate-600">
                          {r.assetCode} - {r.assetName}
                        </Td>
                        <Td className="text-xs text-slate-600">{r.handlerName || 'Chưa phân công'}</Td>
                        <Td className="tabular-nums">{r.scheduledFor ? fmtDate(r.scheduledFor) : '-'}</Td>
                        <Td>
                          <Badge tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>
                        </Td>
                        <Td className="text-xs text-slate-600">
                          {hasResult ? (
                            <span>
                              {r.resultCondition} ({statusLabel(r.resultStatus || '')})
                            </span>
                          ) : (
                            'Chưa ghi nhận'
                          )}
                        </Td>
                        <Td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canManageRepairs && isOpen && (
                              <>
                                <SecondaryButton
                                  size="sm"
                                  onClick={() => {
                                    setSelectedRepair(r);
                                    setAssignError('');
                                    setAssignOpen(true);
                                  }}
                                >
                                  Phân công
                                </SecondaryButton>
                                {hasHandler && (
                                  <>
                                    <SecondaryButton
                                      size="sm"
                                      onClick={() => {
                                        setSelectedRepair(r);
                                        setProgressError('');
                                        setProgressOpen(true);
                                      }}
                                    >
                                      Tiến độ
                                    </SecondaryButton>
                                    <SecondaryButton
                                      size="sm"
                                      onClick={() => {
                                        setSelectedRepair(r);
                                        setResultError('');
                                        setResultOpen(true);
                                      }}
                                    >
                                      Kết quả
                                    </SecondaryButton>
                                  </>
                                )}
                                {hasResult && (
                                  <PrimaryButton size="sm" disabled={submitting} onClick={() => handleComplete(r)}>
                                    Hoàn thành
                                  </PrimaryButton>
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
      ) : (
        <Card>
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">Lịch sử sửa chữa thiết bị</h3>
            <div className="w-full sm:w-80">
              <Select value={historyAssetId} onChange={(e) => setHistoryAssetId(e.target.value)} aria-label="Lọc lịch sử theo thiết bị">
                <option value="">Tất cả thiết bị</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} - {a.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {repairHistory.length === 0 ? (
            <Empty text="Chưa có lịch sử sửa chữa cho thiết bị được chọn." hint="Hãy xóa bộ lọc thiết bị hoặc lập phiếu sửa chữa từ danh sách sự cố." />
          ) : (
            <TableWrap label="Lịch sử sửa chữa thiết bị">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Thiết bị</Th>
                    <Th>Công việc</Th>
                    <Th>Người xử lý</Th>
                    <Th>Ngày hẹn</Th>
                    <Th>Trạng thái</Th>
                    <Th>Kết quả / Tình trạng</Th>
                    <Th>Chi phí</Th>
                    <Th>Nhật ký</Th>
                  </tr>
                </thead>
                <tbody>
                  {repairHistory.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{r.assetCode} - {r.assetName}</Td>
                      <Td>{r.title}</Td>
                      <Td className="text-xs text-slate-600">{r.handlerName || '-'}</Td>
                      <Td className="tabular-nums">{r.scheduledFor ? fmtDate(r.scheduledFor) : '-'}</Td>
                      <Td><Badge tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge></Td>
                      <Td className="text-xs text-slate-600">
                        {r.resultCondition || r.resultNotes
                          ? `${r.resultNotes || ''} ${r.resultCondition ? `(${r.resultCondition})` : ''}`.trim()
                          : 'Chưa ghi nhận'}
                      </Td>
                      <Td className="tabular-nums">{r.cost !== undefined ? fmtMoney(r.cost) : '-'}</Td>
                      <Td>
                        <SecondaryButton size="sm" onClick={() => setHistoryModalRepair(r)}>
                          Xem nhật ký ({r.history?.length ?? 0})
                        </SecondaryButton>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}
      </div>

      <Modal title="Báo cáo sự cố thiết bị" onClose={() => setReportOpen(false)} open={reportOpen}>
        <form noValidate onSubmit={handleReportIncident} className="space-y-4">
          {reportError && <ErrorBox message={reportError} />}
          <Field label="Thiết bị gặp sự cố" required>
            <Select value={reportAssetId} onChange={(e) => setReportAssetId(e.target.value)} required>
              <option value="">Chọn thiết bị</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name} ({a.category})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mức độ nghiêm trọng" required>
            <Select
              value={reportSeverity}
              onChange={(e) => setReportSeverity(e.target.value as 'low' | 'medium' | 'high' | 'critical')}
            >
              <option value="low">Thấp (Chưa ảnh hưởng nhiều)</option>
              <option value="medium">Trung bình (Ảnh hưởng một phần)</option>
              <option value="high">Cao (Cần xử lý gấp)</option>
              <option value="critical">Nghiêm trọng (Ngừng trệ hoạt động)</option>
            </Select>
          </Field>
          <Field label="Mô tả hiện tượng hư hỏng" required>
            <Textarea
              required
              placeholder="VD: Máy chiếu phòng 201 bật không lên hình, đèn báo đỏ nhấp nháy..."
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setReportOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang gửi...' : 'Gửi báo cáo sự cố'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Phân loại mức độ sự cố" onClose={() => { setSeverityOpen(false); setSeverityError(''); }} open={severityOpen}>
        <form noValidate onSubmit={handleChangeSeverity} className="space-y-4">
          {severityError && <ErrorBox message={severityError} />}
          <Field label="Mức độ ưu tiên xử lý" required>
            <Select
              value={newSeverity}
              onChange={(e) => setNewSeverity(e.target.value as 'low' | 'medium' | 'high' | 'critical')}
            >
              <option value="low">Thấp</option>
              <option value="medium">Trung bình</option>
              <option value="high">Cao</option>
              <option value="critical">Nghiêm trọng</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => { setSeverityOpen(false); setSeverityError(''); }}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang lưu...' : 'Lưu mức độ'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Lập phiếu sửa chữa thiết bị" onClose={() => setRepairOpen(false)} open={repairOpen}>
        <form noValidate onSubmit={handleCreateRepair} className="space-y-4">
          {repairError && <ErrorBox message={repairError} />}
          <Field label="Tiêu đề phiếu sửa chữa" required>
            <Input
              required
              value={repairTitle}
              onChange={(e) => setRepairTitle(e.target.value)}
            />
          </Field>
          <Field label="Ngày hẹn dự kiến">
            <Input
              type="date"
              value={repairSchedule}
              onChange={(e) => setRepairSchedule(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setRepairOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang lập...' : 'Lập phiếu'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Phân công nhân sự xử lý" onClose={() => setAssignOpen(false)} open={assignOpen}>
        <form noValidate onSubmit={handleAssignHandler} className="space-y-4">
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
          <Field label="Ghi chú phân công">
            <Textarea
              placeholder="Chỉ dẫn kỹ thuật hoặc yêu cầu cụ thể..."
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setAssignOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang phân công...' : 'Phân công'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Cập nhật tiến độ sửa chữa" onClose={() => setProgressOpen(false)} open={progressOpen}>
        <form noValidate onSubmit={handleAddProgress} className="space-y-4">
          {progressError && <ErrorBox message={progressError} />}
          <Field label="Tiến độ thực tế" required>
            <Textarea
              required
              placeholder="VD: Đã tháo linh kiện kiểm tra, đang chờ thay bóng đèn chiếu..."
              value={progressNote}
              onChange={(e) => setProgressNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setProgressOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang lưu...' : 'Lưu tiến độ'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Ghi nhận kết quả sửa chữa" onClose={() => setResultOpen(false)} open={resultOpen}>
        <form noValidate onSubmit={handleRecordResult} className="space-y-4">
          {resultError && <ErrorBox message={resultError} />}
          <Field label="Mô tả kết quả" required>
            <Textarea
              required
              placeholder="VD: Đã thay thế bóng đèn chiếu và vệ sinh quạt tản nhiệt thành công..."
              value={workResult}
              onChange={(e) => setWorkResult(e.target.value)}
            />
          </Field>
          <Field label="Chi phí sửa chữa (VNĐ)">
            <Input
              type="number"
              min="0"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </Field>
          <Field label="Tình trạng thiết bị sau sửa" required>
            <Input
              required
              value={resCondition}
              onChange={(e) => setResCondition(e.target.value)}
            />
          </Field>
          <Field label="Trạng thái thiết bị" required>
            <Select value={resStatus} onChange={(e) => setResStatus(e.target.value)}>
              <option value="working">Hoạt động tốt</option>
              <option value="damaged">Vẫn còn lỗi / hỏng</option>
              <option value="maintenance">Cần theo dõi thêm</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setResultOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? 'Đang lưu...' : 'Lưu kết quả'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal
        title={`Nhật ký sửa chữa: ${historyModalRepair?.title ?? ''}`}
        onClose={() => setHistoryModalRepair(null)}
        open={Boolean(historyModalRepair)}
      >
        {(historyModalRepair?.history?.length ?? 0) === 0 ? (
          <Empty text="Chưa có nhật ký bước xử lý cho phiếu này." hint="Nhật ký sẽ ghi nhận từ lúc tạo phiếu, phân công, cập nhật tiến độ đến khi hoàn thành." />
        ) : (
          <TableWrap label="Chi tiết nhật ký xử lý phiếu sửa chữa">
            <table className="min-w-full border-separate border-spacing-0 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Thời gian</Th>
                  <Th>Thao tác</Th>
                  <Th>Chi tiết</Th>
                </tr>
              </thead>
              <tbody>
                {(historyModalRepair?.history ?? []).map((h, idx) => {
                  const detail = h.afterData && typeof h.afterData === 'object'
                    ? Object.entries(h.afterData as Record<string, unknown>)
                        .filter(([, v]) => v !== null && v !== undefined && v !== '')
                        .map(([k, v]) => `${k}: ${String(v)}`)
                        .join(' | ')
                    : '';
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <Td className="tabular-nums whitespace-nowrap">{fmtDateTime(h.occurredAt)}</Td>
                      <Td className="font-semibold text-slate-900">{auditOperationLabel(h.operation)}</Td>
                      <Td className="text-slate-600">{detail || '-'}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Modal>
    </div>
  );
};
