import React, { useState, useEffect, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  financeApi,
  FeeCampaign,
  FeeCampaignCreate,
  CampaignRuleSave,
  FeeCategory,
  LookupResult,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field,
  statusTone, statusLabel, fmtDate, Loading, ErrorBox, Empty, Toast,
} from '../../shared/ui';

const STATUS_ISSUED = 'issued';

interface RuleRow {
  feeCategoryId: string;
  gradeLevelId: string;
  classId: string;
  amount: string;
  dueDate: string;
}

export const FeeCampaignsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('fee_campaigns.manage');

  const [list, setList] = useState<FeeCampaign[]>([]);
  const [lookups, setLookups] = useState<LookupResult | null>(null);
  const [feeCategories, setFeeCategories] = useState<FeeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FeeCampaign | null>(null);
  const [name, setName] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('draft');
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [campaignFormError, setCampaignFormError] = useState('');

  const [ruleOpen, setRuleOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<FeeCampaign | null>(null);
  const [ruleRows, setRuleRows] = useState<RuleRow[]>([]);
  const [ruleLoading, setRuleLoading] = useState(false);
  const [ruleError, setRuleError] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyCampaign, setApplyCampaign] = useState<FeeCampaign | null>(null);
  const [applyRules, setApplyRules] = useState<Array<{ gradeLevelId?: string | null; classId?: string | null }>>([]);
  const [applyRulesLoading, setApplyRulesLoading] = useState(false);
  const [applyStudents, setApplyStudents] = useState<string[]>([]);
  const [applySearch, setApplySearch] = useState('');
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applyResult, setApplyResult] = useState<{ createdCount: number; duplicateCount: number } | null>(null);

  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message: msg, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const load = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [campaigns, lk, cats] = await Promise.all([
        financeApi.getFeeCampaigns(),
        financeApi.getLookups(),
        financeApi.getFeeCategories(),
      ]);
      setList(campaigns);
      setLookups(lk);
      setFeeCategories(cats);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải chiến dịch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredSemesters = useMemo(() => {
    if (!lookups) return [];
    if (!academicYearId) return lookups.semesters;
    return lookups.semesters.filter((s) => s.academicYearId === academicYearId);
  }, [lookups, academicYearId]);

  const campaignClasses = useMemo(() => {
    if (!lookups) return [];
    if (!selectedCampaign) return lookups.classes;
    return lookups.classes.filter((c) => c.academicYearId === selectedCampaign.academicYearId);
  }, [lookups, selectedCampaign]);

  const eligibleApplyStudents = useMemo(() => {
    if (!lookups) return [];
    let base = lookups.students;
    if (applyCampaign) {
      const yearClasses = lookups.classes.filter((c) => c.academicYearId === applyCampaign.academicYearId);
      const yearClassIds = new Set(yearClasses.map((c) => c.id));
      const classById = new Map(lookups.classes.map((c) => [c.id, c]));
      const inYear = base.filter((st) => yearClassIds.has(st.classId));
      if (inYear.length > 0) base = inYear;
      if (applyRules.length > 0) {
        base = base.filter((st) => {
          const stClass = classById.get(st.classId);
          return applyRules.some((r) =>
            (r.classId && st.classId === r.classId) ||
            (!r.classId && r.gradeLevelId && stClass?.gradeLevelId === r.gradeLevelId),
          );
        });
      }
    }
    const q = applySearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.code.toLowerCase().includes(q) ||
        st.className.toLowerCase().includes(q),
    );
  }, [lookups, applyCampaign, applyRules, applySearch]);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý chiến dịch học phí.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải chiến dịch học phí..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setAcademicYearId(lookups?.academicYears[0]?.id || '');
    setSemesterId('');
    setDueDate('');
    setStatus('draft');
    setCampaignFormError('');
    setOpen(true);
  };

  const openEditModal = (c: FeeCampaign) => {
    setEditing(c);
    setName(c.name);
    setAcademicYearId(c.academicYearId);
    setSemesterId(c.semesterId || '');
    setDueDate(c.dueOn ? String(c.dueOn).slice(0, 10) : '');
    setStatus(c.status);
    setCampaignFormError('');
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setCampaignFormError('Tên chiến dịch là bắt buộc.'); return; }
    if (!academicYearId) { setCampaignFormError('Vui lòng chọn năm học.'); return; }
    setSavingCampaign(true);
    setCampaignFormError('');
    try {
      const body: FeeCampaignCreate = {
        name: name.trim(),
        academicYearId,
        semesterId: semesterId || undefined,
        dueDate: dueDate || undefined,
        status,
      };
      if (editing) {
        await financeApi.updateFeeCampaign(editing.id, body);
      } else {
        await financeApi.createFeeCampaign(body);
      }
      setOpen(false);
      setEditing(null);
      await load();
      showToast(editing ? 'Cập nhật chiến dịch thành công.' : 'Tạo chiến dịch thành công.');
    } catch (e: unknown) {
      setCampaignFormError(e instanceof Error ? e.message : 'Lưu chiến dịch thất bại.');
    } finally {
      setSavingCampaign(false);
    }
  };

  const openRules = async (campaign: FeeCampaign) => {
    setSelectedCampaign(campaign);
    setRuleError('');
    setRuleLoading(true);
    try {
      const rs = await financeApi.getCampaignRules(campaign.id);
      if (rs.length > 0) {
        setRuleRows(rs.map((r) => ({
          feeCategoryId: r.feeCategoryId,
          gradeLevelId: r.gradeLevelId ?? '',
          classId: r.classId ?? '',
          amount: String(r.amount),
          dueDate: r.dueDate ? String(r.dueDate).slice(0, 10) : '',
        })));
      } else {
        const defaultCat = feeCategories.find((f) => f.isActive)?.id || '';
        setRuleRows([{ feeCategoryId: defaultCat, gradeLevelId: '', classId: '', amount: '', dueDate: '' }]);
      }
      setRuleOpen(true);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Không tải quy định phí.', 'error');
    } finally {
      setRuleLoading(false);
    }
  };

  const saveRules = async () => {
    if (!selectedCampaign) return;
    if (ruleRows.length === 0) {
      setRuleError('Cần ít nhất một dòng quy định phí.');
      return;
    }
    for (const r of ruleRows) {
      if (!r.feeCategoryId) {
        setRuleError('Vui lòng chọn loại phí cho tất cả các dòng.');
        return;
      }
      if (!r.gradeLevelId && !r.classId) {
        setRuleError('Mỗi quy định phí phải chọn Khối hoặc Lớp.');
        return;
      }
      if (r.amount === '' || isNaN(Number(r.amount)) || Number(r.amount) < 0) {
        setRuleError('Số tiền không hợp lệ.');
        return;
      }
    }
    const body: CampaignRuleSave[] = ruleRows.map((r) => ({
      feeCategoryId: r.feeCategoryId,
      gradeLevelId: r.gradeLevelId || undefined,
      classId: r.classId || undefined,
      amount: Number(r.amount),
      dueDate: r.dueDate || undefined,
    }));
    setRuleLoading(true);
    setRuleError('');
    try {
      await financeApi.saveCampaignRules(selectedCampaign.id, body);
      setRuleOpen(false);
      showToast('Lưu quy định phí thành công.');
    } catch (e: unknown) {
      setRuleError(e instanceof Error ? e.message : 'Lưu quy định phí thất bại.');
    } finally {
      setRuleLoading(false);
    }
  };

  const addRuleRow = () =>
    setRuleRows([
      ...ruleRows,
      { feeCategoryId: feeCategories.find((f) => f.isActive)?.id || '', gradeLevelId: '', classId: '', amount: '', dueDate: '' },
    ]);
  const removeRuleRow = (i: number) => setRuleRows(ruleRows.filter((_, idx) => idx !== i));

  const openApplyModal = async (c: FeeCampaign) => {
    setApplyCampaign(c);
    setApplyStudents([]);
    setApplySearch('');
    setApplyError('');
    setApplyResult(null);
    setApplyRules([]);
    setApplyRulesLoading(true);
    setApplyOpen(true);
    try {
      const rs = await financeApi.getCampaignRules(c.id);
      setApplyRules(rs);
      if (rs.length === 0) {
        setApplyError('Chiến dịch chưa có quy định phí. Vui lòng thiết lập Quy định phí trước khi áp dụng.');
      }
    } catch (e: unknown) {
      setApplyError(e instanceof Error ? e.message : 'Không tải quy định phí của chiến dịch.');
    } finally {
      setApplyRulesLoading(false);
    }
  };

  const handleApply = async () => {
    if (!applyCampaign) return;
    if (applyStudents.length === 0) {
      setApplyError('Vui lòng chọn ít nhất một học sinh.');
      return;
    }
    setApplyLoading(true);
    setApplyError('');
    setApplyResult(null);
    try {
      const res = await financeApi.createCampaignAssignments(applyCampaign.id, { studentIds: applyStudents });
      setApplyResult(res);
      showToast(`Đã áp dụng khoản thu cho ${res.createdCount} học sinh (${res.duplicateCount} trùng).`);
    } catch (e: unknown) {
      setApplyError(e instanceof Error ? e.message : 'Áp dụng khoản thu thất bại.');
    } finally {
      setApplyLoading(false);
    }
  };

  const toggleStudent = (id: string) => {
    setApplyStudents((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const statuses = [
    { value: 'draft', label: 'Bản nháp' },
    { value: 'issued', label: 'Đã phát hành' },
    { value: 'closed', label: 'Đã đóng' },
  ];

  const activeCategories = feeCategories.filter((f) => f.isActive);

  return (
    <div>
      <PageHeader
        title="Chiến dịch Học phí"
        subtitle="Tạo đợt thu, thiết lập quy định mức thu theo khối/lớp và áp dụng cho học sinh"
        action={
          <PrimaryButton onClick={openCreateModal}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tạo chiến dịch
          </PrimaryButton>
        }
      />

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} tone={toast.tone} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Danh sách chiến dịch</h3>
          </div>
          {list.length === 0 ? (
            <Empty text="Chưa có chiến dịch học phí." hint="Nhấn 'Tạo chiến dịch' để mở đợt thu học phí mới theo năm học." />
          ) : (
            <TableWrap label="Danh sách chiến dịch học phí">
              <table className="min-w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Tên chiến dịch</Th>
                    <Th>Năm học</Th>
                    <Th>Hạn nộp</Th>
                    <Th>Trạng thái</Th>
                    <Th>Hành động</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{c.name}</Td>
                      <Td>{c.academicYearName ?? '-'}</Td>
                      <Td className="tabular-nums">{fmtDate(c.dueOn)}</Td>
                      <Td>
                        <Badge tone={statusTone(c.status)}>{statusLabel(c.status)}</Badge>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          {c.status !== 'closed' && (
                            <SecondaryButton size="sm" onClick={() => openEditModal(c)}>Sửa</SecondaryButton>
                          )}
                          <SecondaryButton size="sm" onClick={() => openRules(c)}>Quy định phí</SecondaryButton>
                          {c.status === STATUS_ISSUED && (
                            <PrimaryButton size="sm" onClick={() => openApplyModal(c)}>
                              Gói phí
                            </PrimaryButton>
                          )}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900">Bắt đầu nhanh</h3>
            <SecondaryButton size="sm" onClick={openCreateModal}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Tạo mới
            </SecondaryButton>
          </div>
          <p className="text-sm text-slate-600 mb-4">Quy trình thiết lập một đợt thu học phí:</p>
          <ol className="text-sm text-slate-700 space-y-2 list-decimal pl-4">
            <li>Tạo chiến dịch, chọn năm học và ngày hạn nộp.</li>
            <li>Thiết lập quy định phí cho từng khối hoặc lớp.</li>
            <li>Phát hành chiến dịch rồi chọn "Gói phí" để áp dụng khoản thu cho học sinh.</li>
          </ol>
        </Card>
      </div>

      <Modal title={editing ? 'Cập nhật chiến dịch' : 'Tạo chiến dịch học phí'} onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleSave} className="space-y-4">
          {campaignFormError && <ErrorBox message={campaignFormError} />}
          <Field label="Tên chiến dịch" required>
            <Input required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Năm học" required>
            <Select
              required
              value={academicYearId}
              onChange={(e) => {
                setAcademicYearId(e.target.value);
                setSemesterId('');
              }}
            >
              <option value="">Chọn năm học</option>
              {(lookups?.academicYears ?? []).map((y) => (
                <option key={y.id} value={y.id}>{y.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Học kỳ (tùy chọn)">
            <Select value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
              <option value="">Tất cả học kỳ</option>
              {filteredSemesters.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Ngày hạn nộp">
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Field label="Trạng thái">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={savingCampaign}>
              {savingCampaign ? 'Đang lưu...' : (editing ? 'Cập nhật' : 'Tạo')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Quy định phí: ${selectedCampaign?.name ?? ''}`} onClose={() => setRuleOpen(false)} open={ruleOpen}>
        <div className="space-y-4">
          {ruleError && <ErrorBox message={ruleError} />}
          <p className="text-sm text-slate-500">Mức phí áp dụng cho mỗi loại phí theo khối hoặc lớp cụ thể.</p>
          <div className="space-y-3">
            {ruleRows.map((r, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Field label="Loại phí" required>
                    <Select
                      value={r.feeCategoryId}
                      onChange={(e) => setRuleRows(ruleRows.map((row, idx) => idx === i ? { ...row, feeCategoryId: e.target.value } : row))}
                    >
                      <option value="">Chọn loại phí</option>
                      {activeCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.code} - {cat.name}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Khối">
                    <Select
                      value={r.gradeLevelId}
                      onChange={(e) => setRuleRows(ruleRows.map((row, idx) => idx === i ? { ...row, gradeLevelId: e.target.value, classId: '' } : row))}
                    >
                      <option value="">Chọn theo lớp bên dưới</option>
                      {(lookups?.grades ?? []).map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                  <Field label="Lớp (ghi đè khối)">
                    <Select
                      value={r.classId}
                      onChange={(e) => setRuleRows(ruleRows.map((row, idx) => idx === i ? { ...row, classId: e.target.value, gradeLevelId: '' } : row))}
                    >
                      <option value="">Tất cả lớp thuộc khối</option>
                      {campaignClasses.map((cl) => (
                        <option key={cl.id} value={cl.id}>{cl.code} - {cl.name}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Số tiền (VND)" required>
                    <Input
                      type="number"
                      min="0"
                      value={r.amount}
                      onChange={(e) => setRuleRows(ruleRows.map((row, idx) => idx === i ? { ...row, amount: e.target.value } : row))}
                    />
                  </Field>
                  <Field label="Đến hạn">
                    <Input
                      type="date"
                      value={r.dueDate}
                      onChange={(e) => setRuleRows(ruleRows.map((row, idx) => idx === i ? { ...row, dueDate: e.target.value } : row))}
                    />
                  </Field>
                </div>
                {ruleRows.length > 1 && (
                  <div className="flex justify-end">
                    <SecondaryButton size="sm" onClick={() => removeRuleRow(i)}>Xóa dòng</SecondaryButton>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <SecondaryButton size="sm" onClick={addRuleRow}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Thêm quy định
            </SecondaryButton>
            <div className="flex gap-2">
              <SecondaryButton type="button" onClick={() => setRuleOpen(false)}>Hủy</SecondaryButton>
              <PrimaryButton onClick={saveRules} disabled={ruleLoading}>
                {ruleLoading ? 'Đang lưu...' : 'Lưu quy định'}
              </PrimaryButton>
            </div>
          </div>
        </div>
      </Modal>

      <Modal title={`Gói phí: ${applyCampaign?.name ?? ''}`} onClose={() => setApplyOpen(false)} open={applyOpen}>
        <div className="space-y-4">
          {applyError && <ErrorBox message={applyError} />}
          <p className="text-sm text-slate-600">Chọn học sinh được áp dụng quy định phí của chiến dịch này.</p>
          <div className="flex gap-2 items-center">
            <Input
              aria-label="Tìm kiếm học sinh áp dụng gói phí"
              placeholder="Tìm theo mã, tên học sinh hoặc lớp..."
              value={applySearch}
              onChange={(e) => setApplySearch(e.target.value)}
            />
            <SecondaryButton
              size="sm"
              disabled={applyRulesLoading || applyLoading || eligibleApplyStudents.length === 0}
              onClick={() => setApplyStudents(eligibleApplyStudents.map((st) => st.id))}
            >
              Chọn tất cả
            </SecondaryButton>
            <SecondaryButton size="sm" onClick={() => setApplyStudents([])}>Bỏ chọn</SecondaryButton>
          </div>
          {applyRulesLoading ? (
            <Loading text="Đang tải danh sách học sinh phù hợp..." />
          ) : (
            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {eligibleApplyStudents.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-600">Không có học sinh phù hợp quy định phí hiện tại.</div>
              ) : (
                eligibleApplyStudents.map((st) => {
                  const checked = applyStudents.includes(st.id);
                  return (
                    <label key={st.id} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(st.id)}
                        className="rounded text-[#0B4F8A] focus:ring-[#0B4F8A]"
                      />
                      <span className="font-medium text-slate-900">{st.code} - {st.name}</span>
                      <span className="text-xs text-slate-600 ml-auto">{st.className}</span>
                    </label>
                  );
                })
              )}
            </div>
          )}
          {applyResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <p className="text-sm text-emerald-800">
                Đã tạo {applyResult.createdCount} khoản thu, {applyResult.duplicateCount} khoản đã tồn tại được bỏ qua.
              </p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setApplyOpen(false)}>Đóng</SecondaryButton>
            <PrimaryButton onClick={handleApply} disabled={applyRulesLoading || applyLoading || eligibleApplyStudents.length === 0}>
              {applyLoading ? 'Đang áp dụng...' : `Gói phí (${applyStudents.length})`}
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};
