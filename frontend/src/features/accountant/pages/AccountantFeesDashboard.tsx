import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Search,
  Plus,
  FileText,
  ExternalLink,
  Check,
  X,
  Loader2,
  Banknote,
  Layers,
  Download,
  Bell,
} from 'lucide-react';
import {
  PageHeader,
  Stat,
  Card,
  CardHeader,
  TableWrap,
  Th,
  Td,
  Badge,
  Modal,
  ConfirmDialog,
  PrimaryButton,
  SecondaryButton,
  DangerButton,
  Input,
  Select,
  Textarea,
  Field,
  Loading,
  ErrorBox,
  Empty,
  Toast,
  useToast,
  PortalTabBar,
  fmtMoney,
  statusTone,
  statusLabel,
} from '../../shared/ui';
import { accountantApi } from '../services/accountantApi';
import {
  AccountantFeeCategory,
  AccountantFeeOverview,
  AccountantFeePlan,
  AccountantStudentFeeRecord,
} from '../types/accountant.types';
import { StudentFeeExemptionRequest } from '../../student/types/student.types';

type FeesTabKey = 'records' | 'exemptions' | 'plans';

interface NewPlanFormState {
  feeCategoryId: string;
  title: string;
  academicYear: string;
  semester: string;
  gradeLevel: string;
  standardAmount: string;
  dueDate: string;
  description: string;
}

type PlanFieldErrors = Partial<Record<keyof NewPlanFormState, string>>;

const DEFAULT_PLAN_FORM = (feeCategoryId = ''): NewPlanFormState => ({
  feeCategoryId,
  title: '',
  academicYear: '',
  semester: 'Học kỳ I',
  gradeLevel: '',
  standardAmount: '500000',
  dueDate: '',
  description: '',
});

export const AccountantFeesDashboard: React.FC = () => {
  const { toast, showToast, clearToast } = useToast();

  const [activeTab, setActiveTab] = useState<FeesTabKey>('records');
  const [overview, setOverview] = useState<AccountantFeeOverview | null>(null);
  const [exemptions, setExemptions] = useState<StudentFeeExemptionRequest[]>([]);
  const [categories, setCategories] = useState<AccountantFeeCategory[]>([]);
  const [plans, setPlans] = useState<AccountantFeePlan[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exemptionStatusFilter, setExemptionStatusFilter] = useState('all');

  // Reminders & Export
  const [isSendingReminders, setIsSendingReminders] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  // Manual Cash Payment ConfirmDialog
  const [cashDialog, setCashDialog] = useState<{
    record: AccountantStudentFeeRecord;
    note: string;
  } | null>(null);
  const [isConfirmingCash, setIsConfirmingCash] = useState(false);

  // Exemption Review ConfirmDialog
  const [reviewDialog, setReviewDialog] = useState<{
    request: StudentFeeExemptionRequest;
    approve: boolean;
    note: string;
  } | null>(null);
  const [isReviewingExemption, setIsReviewingExemption] = useState(false);

  // Create Plan Modal
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [newPlan, setNewPlan] = useState<NewPlanFormState>(() => DEFAULT_PLAN_FORM());
  const [planFieldErrors, setPlanFieldErrors] = useState<PlanFieldErrors>({});
  const [planSubmitError, setPlanSubmitError] = useState('');

  const planFormRef = useRef<HTMLFormElement>(null);

  const loadData = useCallback(
    async (overrides?: { status?: string; search?: string; exemptionStatus?: string }) => {
      const nextStatus = overrides?.status ?? statusFilter;
      const nextSearch = overrides?.search ?? searchTerm;
      const nextExemptionStatus = overrides?.exemptionStatus ?? exemptionStatusFilter;

      setIsLoading(true);
      setLoadError('');
      try {
        const [ov, ex, cats, pl] = await Promise.all([
          accountantApi.getOverview({ status: nextStatus, search: nextSearch }),
          accountantApi.getAllExemptions(nextExemptionStatus),
          accountantApi.getCategories(),
          accountantApi.getFeePlans(),
        ]);
        setOverview(ov);
        setExemptions(ex);
        setCategories(cats);
        setPlans(pl);
        if (cats.length > 0) {
          setNewPlan((prev) => (prev.feeCategoryId ? prev : { ...prev, feeCategoryId: cats[0].id }));
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Không thể tải dữ liệu thu học phí. Vui lòng thử lại.';
        setLoadError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [statusFilter, searchTerm, exemptionStatusFilter],
  );

  useEffect(() => {
    void loadData();
  }, [statusFilter, exemptionStatusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadData();
  };

  const handleResetRecordFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    void loadData({ status: 'all', search: '' });
  };

  const handleConfirmManualCashPay = async () => {
    if (!cashDialog) return;
    setIsConfirmingCash(true);
    setActionError('');
    try {
      const note = cashDialog.note.trim() || 'Thu trực tiếp tại Phòng Kế toán';
      const updated = await accountantApi.confirmManualPayment(cashDialog.record.id, note);
      const itemTitle = cashDialog.record.title;
      setCashDialog(null);
      showToast(
        `Đã gạch nợ thành công "${itemTitle}"${updated.receiptCode ? ` (Biên lai: ${updated.receiptCode})` : ''}.`,
        'success',
      );
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể gạch nợ lúc này.';
      setCashDialog(null);
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsConfirmingCash(false);
    }
  };

  const openReviewDialog = (request: StudentFeeExemptionRequest, approve: boolean) => {
    setActionError('');
    setReviewDialog({
      request,
      approve,
      note: approve
        ? request.policyType === 'gia_han'
          ? 'Chấp thuận gia hạn hạn nộp thêm 15 ngày theo đề nghị.'
          : 'Hồ sơ minh chứng hợp lệ theo Nghị định 81/2021/NĐ-CP.'
        : '',
    });
  };

  const handleConfirmReviewExemption = async () => {
    if (!reviewDialog) return;
    const { request, approve, note } = reviewDialog;
    setIsReviewingExemption(true);
    setActionError('');
    try {
      const res = await accountantApi.reviewExemption(request.id, {
        approve,
        reviewNotes: note.trim(),
      });
      setReviewDialog(null);
      showToast(res.message, 'success');
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể xử lý hồ sơ miễn giảm.';
      setReviewDialog(null);
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsReviewingExemption(false);
    }
  };

  const handleSendReminders = async () => {
    setIsSendingReminders(true);
    setActionError('');
    try {
      const res = await accountantApi.sendReminders();
      showToast(res.message, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi nhắc nợ tự động.';
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSendingReminders(false);
    }
  };

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    setActionError('');
    try {
      await accountantApi.exportCsv({ status: statusFilter, search: searchTerm });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không xuất được báo cáo.';
      setActionError(msg);
      showToast(msg, 'error');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const openCreatePlanModal = () => {
    setPlanFieldErrors({});
    setPlanSubmitError('');
    setNewPlan(DEFAULT_PLAN_FORM(categories[0]?.id || ''));
    setCreatePlanOpen(true);
  };

  const updatePlanField = <K extends keyof NewPlanFormState>(field: K, value: NewPlanFormState[K]) => {
    setNewPlan((prev) => ({ ...prev, [field]: value }));
    if (planFieldErrors[field]) {
      setPlanFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (planSubmitError) setPlanSubmitError('');
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: PlanFieldErrors = {};
    const parsedAmount = Number(newPlan.standardAmount);

    if (!newPlan.feeCategoryId) {
      errors.feeCategoryId = 'Vui lòng chọn danh mục khoản thu.';
    }
    if (!newPlan.title.trim()) {
      errors.title = 'Vui lòng nhập tên đợt thu.';
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      errors.standardAmount = 'Vui lòng nhập mức thu hợp lệ lớn hơn 0đ.';
    }
    if (!newPlan.academicYear.trim()) {
      errors.academicYear = 'Vui lòng nhập năm học.';
    }
    if (!newPlan.gradeLevel) {
      errors.gradeLevel = 'Vui lòng chọn phạm vi áp dụng.';
    }
    if (!newPlan.dueDate) {
      errors.dueDate = 'Vui lòng chọn hạn nộp.';
    }

    if (Object.keys(errors).length > 0) {
      setPlanFieldErrors(errors);
      const firstInvalidField = Object.keys(errors)[0];
      const control = planFormRef.current?.elements.namedItem(firstInvalidField);
      if (control instanceof HTMLElement) {
        control.focus();
      }
      return;
    }

    setIsCreatingPlan(true);
    setPlanSubmitError('');
    try {
      await accountantApi.createFeePlan({
        feeCategoryId: newPlan.feeCategoryId,
        title: newPlan.title.trim(),
        academicYear: newPlan.academicYear.trim(),
        semester: newPlan.semester,
        gradeLevel: newPlan.gradeLevel,
        standardAmount: parsedAmount,
        dueDate: new Date(newPlan.dueDate).toISOString(),
        description: newPlan.description.trim() || undefined,
      });
      setCreatePlanOpen(false);
      setNewPlan(DEFAULT_PLAN_FORM(categories[0]?.id || ''));
      showToast('Đã phát hành đợt thu mới và đồng bộ công nợ cho học sinh.', 'success');
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo đợt thu mới.';
      setPlanSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setIsCreatingPlan(false);
    }
  };

  const pendingExemptionsCount = overview?.pendingExemptionsCount ?? 0;

  const tabs = useMemo(
    () => [
      {
        key: 'records',
        label: 'Công nợ & Gạch nợ tại quầy',
        icon: <Banknote className="w-4 h-4" aria-hidden="true" />,
      },
      {
        key: 'exemptions',
        label:
          pendingExemptionsCount > 0
            ? `Duyệt hồ sơ Miễn giảm (NĐ 81) (${pendingExemptionsCount})`
            : 'Duyệt hồ sơ Miễn giảm (NĐ 81)',
        icon: <ShieldCheck className="w-4 h-4" aria-hidden="true" />,
      },
      {
        key: 'plans',
        label: 'Đợt thu & Biểu phí',
        icon: <Layers className="w-4 h-4" aria-hidden="true" />,
      },
    ],
    [pendingExemptionsCount],
  );

  const records = overview?.records ?? [];
  const hasRecordFilters = Boolean(searchTerm.trim()) || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} tone={toast.tone} onClose={clearToast} />}

      <PageHeader
        icon={<Banknote className="w-6 h-6" />}
        title="Thu học phí Cổng Học sinh & Phụ huynh"
        subtitle="Theo dõi công nợ đồng bộ, gạch nợ tại quầy, duyệt miễn giảm NĐ 81 và phát hành đợt thu"
        action={
          <>
            <SecondaryButton onClick={handleSendReminders} disabled={isSendingReminders}>
              {isSendingReminders ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isSendingReminders ? 'Đang gửi nhắc nợ...' : 'Gửi nhắc nợ tự động'}</span>
            </SecondaryButton>

            <PrimaryButton
              type="button"
              onClick={() => void handleExportCsv()}
              disabled={isExportingCsv}
              className="bg-emerald-700 hover:bg-emerald-800 focus-visible:outline-emerald-700"
            >
              {isExportingCsv ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isExportingCsv ? 'Đang xuất...' : 'Xuất CSV'}</span>
            </PrimaryButton>
          </>
        }
      />

      {actionError && <ErrorBox message={actionError} />}

      {isLoading && !overview ? (
        <Loading text="Đang đồng bộ dữ liệu thu học phí..." />
      ) : loadError && !overview ? (
        <ErrorBox message={loadError} onRetry={() => void loadData()} />
      ) : (
        <>
          {loadError && <ErrorBox message={loadError} onRetry={() => void loadData()} />}

          {/* Row 1: KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-4">
            <Stat
              label="Tổng phải thu"
              value={overview ? fmtMoney(overview.totalExpected) : '-'}
              icon={<Wallet className="w-5 h-5" />}
              iconBg="bg-blue-50"
              tone="text-[#1877F2]"
              hint={`${overview?.totalRecordsCount ?? 0} khoản thu phát hành`}
            />
            <Stat
              label="Đã thu thực tế"
              value={overview ? fmtMoney(overview.totalCollected) : '-'}
              icon={<CheckCircle2 className="w-5 h-5" />}
              iconBg="bg-emerald-50"
              tone="text-emerald-700"
              hint={`${overview?.paidRecordsCount ?? 0} khoản đã hoàn tất`}
            />
            <Stat
              label="Công nợ còn lại"
              value={overview ? fmtMoney(overview.totalOutstanding) : '-'}
              icon={<Clock className="w-5 h-5" />}
              iconBg="bg-rose-50"
              tone="text-rose-700"
              hint={
                overview && overview.overdueRecordsCount > 0
                  ? `${overview.overdueRecordsCount} khoản quá hạn`
                  : 'Chờ thanh toán / gạch nợ'
              }
            />
            <Stat
              label="Hồ sơ NĐ 81 chờ duyệt"
              value={`${pendingExemptionsCount} hồ sơ`}
              icon={<ShieldCheck className="w-5 h-5" />}
              iconBg="bg-amber-50"
              tone="text-amber-700"
              hint="Mở danh sách xét duyệt miễn giảm"
              onClick={() => setActiveTab('exemptions')}
            />
          </div>

          {/* Row 2: Category Breakdown */}
          {overview && overview.categoryBreakdown && overview.categoryBreakdown.length > 0 && (
            <Card>
              <CardHeader
                title="Tiến độ thu chi theo danh mục"
                action={
                  overview.overdueRecordsCount > 0 ? (
                    <Badge tone="red">{overview.overdueRecordsCount} khoản quá hạn</Badge>
                  ) : undefined
                }
              />
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-3.5">
                {overview.categoryBreakdown.map((cat) => {
                  const pct =
                    cat.totalExpected > 0
                      ? Math.min(100, Math.round((cat.totalCollected / cat.totalExpected) * 100))
                      : 0;
                  return (
                    <div
                      key={cat.category}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-800 truncate">{cat.categoryLabel}</span>
                        <span className="font-black text-[#1877F2] tabular-nums shrink-0">{pct}%</span>
                      </div>
                      <div
                        className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Tiến độ thu ${cat.categoryLabel}`}
                      >
                        <div
                          className="h-full bg-[#1877F2] rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                        <span>Đã thu: {fmtMoney(cat.totalCollected)}</span>
                        <span>Còn: {fmtMoney(cat.totalOutstanding)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Sub-tabs */}
          <PortalTabBar
            tabs={tabs}
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as FeesTabKey)}
            ariaLabel="Quản lý thu học phí Cổng Học sinh và Phụ huynh"
            idPrefix="acc-fees"
          />

          <div
            role="tabpanel"
            id={`acc-fees-panel-${activeTab}`}
            aria-labelledby={`acc-fees-tab-${activeTab}`}
          >
            {isLoading ? (
              <Loading text="Đang cập nhật dữ liệu..." />
            ) : activeTab === 'records' ? (
              <Card>
                <CardHeader
                  title="Công nợ & Gạch nợ tại quầy"
                  action={
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                      <search className="flex-1 sm:flex-initial">
                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                          <label htmlFor="acc-fees-search" className="sr-only">
                            Tìm học sinh, khoản thu hoặc mã biên lai
                          </label>
                          <div className="relative flex-1 sm:w-64">
                            <Search
                              className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                              aria-hidden="true"
                            />
                            <Input
                              id="acc-fees-search"
                              type="search"
                              name="search"
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              placeholder="Tìm học sinh, khoản thu, biên lai..."
                              className="pl-9"
                            />
                          </div>
                          <PrimaryButton type="submit">Tìm</PrimaryButton>
                        </form>
                      </search>

                      <div className="sm:w-48">
                        <label htmlFor="acc-fees-status-filter" className="sr-only">
                          Lọc theo trạng thái thanh toán
                        </label>
                        <Select
                          id="acc-fees-status-filter"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                        >
                          <option value="all">Tất cả trạng thái</option>
                          <option value="unpaid">Chưa thanh toán</option>
                          <option value="pending">Chưa đến hạn</option>
                          <option value="paid">Đã thanh toán</option>
                        </Select>
                      </div>
                    </div>
                  }
                />

                {records.length === 0 ? (
                  <Empty
                    text="Không có khoản thu nào phù hợp."
                    hint={
                      hasRecordFilters
                        ? 'Thử thay đổi từ khóa tìm kiếm hoặc chọn Tất cả trạng thái.'
                        : 'Phát hành đợt thu mới ở tab Đợt thu & Biểu phí để đồng bộ công nợ cho học sinh.'
                    }
                    action={
                      hasRecordFilters ? (
                        <SecondaryButton onClick={handleResetRecordFilters}>Xóa bộ lọc</SecondaryButton>
                      ) : (
                        <PrimaryButton onClick={() => setActiveTab('plans')}>
                          Mở Đợt thu &amp; Biểu phí
                        </PrimaryButton>
                      )
                    }
                  />
                ) : (
                  <TableWrap label="Bảng công nợ và gạch nợ tại quầy">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead>
                        <tr>
                          <Th>Học sinh</Th>
                          <Th>Khoản thu</Th>
                          <Th>Học kỳ</Th>
                          <Th className="text-right">Phải nộp</Th>
                          <Th className="text-right">Miễn giảm</Th>
                          <Th>Trạng thái</Th>
                          <Th>Biên lai</Th>
                          <Th className="text-right">Thao tác</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <Td className="whitespace-nowrap">
                              <div className="font-semibold text-slate-900">{r.studentName}</div>
                              {r.studentCode && (
                                <div className="text-xs text-slate-600 mt-0.5">{r.studentCode}</div>
                              )}
                            </Td>
                            <Td>
                              <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                                <span>{r.title}</span>
                                {r.isOverdue && <Badge tone="red">Quá hạn</Badge>}
                                {!r.isOverdue && r.isDueSoon && <Badge tone="amber">Sắp đến hạn</Badge>}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                Hạn: {r.dueDateFormatted}
                              </div>
                            </Td>
                            <Td className="text-slate-600 whitespace-nowrap">
                              {r.semester} ({r.academicYear})
                            </Td>
                            <Td className="text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              <div>{fmtMoney(r.finalAmount)}</div>
                              {r.paidAmount > 0 && r.remainingAmount > 0 && (
                                <div className="text-xs font-medium text-amber-700 mt-0.5">
                                  Còn {fmtMoney(r.remainingAmount)}
                                </div>
                              )}
                            </Td>
                            <Td className="text-right text-emerald-700 font-semibold tabular-nums whitespace-nowrap">
                              {r.discountAmount > 0 ? `-${fmtMoney(r.discountAmount)}` : '0đ'}
                            </Td>
                            <Td>
                              <Badge tone={statusTone(r.status)}>
                                {r.statusTextVi || statusLabel(r.status)}
                              </Badge>
                            </Td>
                            <Td className="font-mono text-xs text-slate-700 whitespace-nowrap">
                              {r.receiptCode || '-'}
                            </Td>
                            <Td className="text-right whitespace-nowrap">
                              {r.status !== 'paid' ? (
                                <PrimaryButton
                                  size="sm"
                                  onClick={() => setCashDialog({ record: r, note: '' })}
                                >
                                  Thu tiền mặt
                                </PrimaryButton>
                              ) : (
                                <span className="text-xs font-medium text-slate-600">Đã hoàn tất</span>
                              )}
                            </Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>
            ) : activeTab === 'exemptions' ? (
              <Card>
                <CardHeader
                  title="Danh sách hồ sơ miễn giảm học phí (NĐ 81/2021/NĐ-CP)"
                  action={
                    <div className="sm:w-48">
                      <label htmlFor="acc-exemptions-status-filter" className="sr-only">
                        Lọc trạng thái hồ sơ miễn giảm
                      </label>
                      <Select
                        id="acc-exemptions-status-filter"
                        value={exemptionStatusFilter}
                        onChange={(e) => setExemptionStatusFilter(e.target.value)}
                      >
                        <option value="all">Tất cả hồ sơ</option>
                        <option value="pending">Chờ duyệt</option>
                        <option value="approved">Đã phê duyệt</option>
                        <option value="rejected">Từ chối</option>
                      </Select>
                    </div>
                  }
                />

                {exemptions.length === 0 ? (
                  <Empty
                    text="Không có hồ sơ miễn giảm nào phù hợp."
                    hint={
                      exemptionStatusFilter !== 'all'
                        ? 'Thử chọn Tất cả hồ sơ để xem toàn bộ danh sách đã tiếp nhận.'
                        : 'Hồ sơ miễn giảm do học sinh hoặc phụ huynh gửi từ Cổng Học sinh sẽ hiển thị tại đây.'
                    }
                    action={
                      exemptionStatusFilter !== 'all' ? (
                        <SecondaryButton onClick={() => setExemptionStatusFilter('all')}>
                          Xem tất cả hồ sơ
                        </SecondaryButton>
                      ) : undefined
                    }
                  />
                ) : (
                  <div className="p-5 space-y-3.5">
                    {exemptions.map((req) => (
                      <article
                        key={req.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-sm text-slate-900">
                                {req.studentName} ({req.studentCode} - {req.className})
                              </h4>
                              <Badge tone="navy">
                                {req.policyType === 'gia_han' ? 'Gia hạn 15 ngày' : `Giảm ${req.discountPercentage}%`}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-600">
                              {req.policyTypeName} - {req.academicYear} ({req.semester})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {req.status === 'pending' ? (
                              <>
                                <PrimaryButton
                                  size="sm"
                                  onClick={() => openReviewDialog(req, true)}
                                >
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {req.policyType === 'gia_han' ? 'Duyệt gia hạn 15 ngày' : 'Phê duyệt & Cấn trừ'}
                                  </span>
                                </PrimaryButton>
                                <DangerButton
                                  size="sm"
                                  onClick={() => openReviewDialog(req, false)}
                                >
                                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Từ chối</span>
                                </DangerButton>
                              </>
                            ) : (
                              <Badge tone={statusTone(req.status)}>
                                {req.statusTextVi || statusLabel(req.status)}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-1.5 text-xs text-slate-700">
                          <div>
                            <strong className="text-slate-900">Căn cứ:</strong> {req.reason}
                          </div>
                          {req.attachmentFileName && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-[#1877F2]" aria-hidden="true" />
                              <span>Minh chứng:</span>
                              {req.attachmentUrl && req.attachmentUrl.startsWith('/uploads/') ? (
                                <a
                                  href={req.attachmentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-[#1877F2] hover:underline inline-flex items-center gap-1 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
                                >
                                  <span>{req.attachmentFileName}</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              ) : (
                                <strong className="text-slate-900">{req.attachmentFileName}</strong>
                              )}
                            </div>
                          )}
                          {req.reviewNotes && (
                            <div className="pt-1 border-t border-slate-200/70 text-slate-600">
                              <strong className="text-slate-800">Ghi chú xét duyệt:</strong>{' '}
                              {req.reviewNotes}
                              {req.reviewedBy ? ` (${req.reviewedBy})` : ''}
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </Card>
            ) : (
              <Card>
                <CardHeader
                  title="Đợt thu & Biểu phí năm học"
                  action={
                    <PrimaryButton onClick={openCreatePlanModal}>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Phát hành đợt thu mới</span>
                    </PrimaryButton>
                  }
                />

                {plans.length === 0 ? (
                  <Empty
                    text="Chưa có đợt thu nào được phát hành."
                    hint="Tạo đợt thu mới để thiết lập mức thu theo năm học và tự động đồng bộ công nợ cho học sinh."
                    action={
                      <PrimaryButton onClick={openCreatePlanModal}>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Phát hành đợt thu mới</span>
                      </PrimaryButton>
                    }
                  />
                ) : (
                  <TableWrap label="Danh sách đợt thu và biểu phí năm học">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead>
                        <tr>
                          <Th>Tên đợt thu</Th>
                          <Th>Danh mục</Th>
                          <Th>Học kỳ / Năm học</Th>
                          <Th>Phạm vi</Th>
                          <Th className="text-right">Mức thu</Th>
                          <Th>Hạn nộp</Th>
                          <Th>Trạng thái</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {plans.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70">
                            <Td className="font-semibold text-slate-900">{p.title}</Td>
                            <Td className="text-slate-700 whitespace-nowrap">{p.categoryName}</Td>
                            <Td className="text-slate-600 whitespace-nowrap">
                              {p.semester} ({p.academicYear})
                            </Td>
                            <Td className="text-slate-600 whitespace-nowrap">
                              {p.gradeLevel || 'Toàn trường'}
                            </Td>
                            <Td className="text-right font-bold text-[#1877F2] tabular-nums whitespace-nowrap">
                              {fmtMoney(p.standardAmount)}
                            </Td>
                            <Td className="tabular-nums whitespace-nowrap text-slate-700">
                              {p.dueDateFormatted}
                            </Td>
                            <Td>
                              <Badge tone={p.isActive ? 'green' : 'slate'}>
                                {p.isActive ? 'Đang áp dụng' : 'Ngưng áp dụng'}
                              </Badge>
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
        </>
      )}

      {/* Manual Cash Payment ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(cashDialog)}
        title="Xác nhận thu tiền mặt"
        message={
          cashDialog
            ? `Xác nhận đã thu tiền mặt tại quầy cho học sinh ${cashDialog.record.studentName} - khoản "${cashDialog.record.title}" (${fmtMoney(cashDialog.record.finalAmount)}) và xuất biên lai điện tử?`
            : ''
        }
        confirmLabel="Xác nhận thu tiền"
        tone="primary"
        busy={isConfirmingCash}
        noteLabel="Ghi chú thu tiền (không bắt buộc)"
        noteValue={cashDialog?.note ?? ''}
        notePlaceholder="VD: Thu trực tiếp tại Phòng Kế toán"
        noteRequired={false}
        onNoteChange={(value) => setCashDialog((prev) => (prev ? { ...prev, note: value } : null))}
        onConfirm={() => void handleConfirmManualCashPay()}
        onClose={() => {
          if (!isConfirmingCash) setCashDialog(null);
        }}
      />

      {/* Exemption Review ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(reviewDialog)}
        title={
          reviewDialog?.approve
            ? reviewDialog.request.policyType === 'gia_han'
              ? 'Phê duyệt gia hạn hạn nộp (15 ngày)'
              : 'Phê duyệt hồ sơ miễn giảm (NĐ 81)'
            : 'Từ chối hồ sơ miễn giảm / gia hạn'
        }
        message={
          reviewDialog
            ? reviewDialog.approve
              ? reviewDialog.request.policyType === 'gia_han'
                ? `Xác nhận duyệt gia hạn hạn nộp thêm 15 ngày cho học sinh ${reviewDialog.request.studentName} (${reviewDialog.request.studentCode} - ${reviewDialog.request.className})?`
                : `Xác nhận phê duyệt hồ sơ miễn giảm ${reviewDialog.request.discountPercentage}% cho học sinh ${reviewDialog.request.studentName} (${reviewDialog.request.studentCode} - ${reviewDialog.request.className}) và tự động cấn trừ vào công nợ?`
              : `Xác nhận từ chối hồ sơ của học sinh ${reviewDialog.request.studentName} (${reviewDialog.request.studentCode} - ${reviewDialog.request.className})?`
            : ''
        }
        confirmLabel={
          reviewDialog?.approve
            ? reviewDialog.request.policyType === 'gia_han'
              ? 'Duyệt gia hạn 15 ngày'
              : 'Phê duyệt & Cấn trừ'
            : 'Xác nhận từ chối'
        }
        tone={reviewDialog?.approve ? 'primary' : 'danger'}
        busy={isReviewingExemption}
        noteLabel={reviewDialog?.approve ? 'Ghi chú phê duyệt' : 'Lý do từ chối'}
        noteValue={reviewDialog?.note ?? ''}
        notePlaceholder={
          reviewDialog?.approve
            ? 'VD: Hồ sơ minh chứng hợp lệ theo Nghị định 81/2021/NĐ-CP.'
            : 'Nhập lý do từ chối hồ sơ (bắt buộc)...'
        }
        noteRequired={reviewDialog ? !reviewDialog.approve : false}
        onNoteChange={(value) => setReviewDialog((prev) => (prev ? { ...prev, note: value } : null))}
        onConfirm={() => void handleConfirmReviewExemption()}
        onClose={() => {
          if (!isReviewingExemption) setReviewDialog(null);
        }}
      />

      {/* Create New Fee Plan Modal */}
      <Modal
        open={createPlanOpen}
        title="Phát hành đợt thu mới"
        onClose={() => {
          if (!isCreatingPlan) setCreatePlanOpen(false);
        }}
        footer={
          <>
            <SecondaryButton
              type="button"
              disabled={isCreatingPlan}
              onClick={() => setCreatePlanOpen(false)}
            >
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" form="create-plan-form" disabled={isCreatingPlan}>
              {isCreatingPlan ? 'Đang phát hành...' : 'Xác nhận phát hành'}
            </PrimaryButton>
          </>
        }
      >
        <form
          id="create-plan-form"
          ref={planFormRef}
          onSubmit={(e) => void handleCreatePlan(e)}
          noValidate
          className="space-y-4"
        >
          {planSubmitError && <ErrorBox message={planSubmitError} />}

          <Field label="Danh mục khoản thu" required error={planFieldErrors.feeCategoryId}>
            <Select
              name="feeCategoryId"
              value={newPlan.feeCategoryId}
              onChange={(e) => updatePlanField('feeCategoryId', e.target.value)}
            >
              {categories.length === 0 ? (
                <option value="">Chưa có danh mục khoản thu</option>
              ) : (
                categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </Select>
          </Field>

          <Field label="Tên đợt thu" required error={planFieldErrors.title}>
            <Input
              name="title"
              type="text"
              autoFocus
              value={newPlan.title}
              onChange={(e) => updatePlanField('title', e.target.value)}
              placeholder="VD: Tiền ôn thi chuyên đề HKII"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Mức thu (VNĐ)" required error={planFieldErrors.standardAmount}>
              <Input
                name="standardAmount"
                type="number"
                inputMode="numeric"
                min={1000}
                step={1000}
                value={newPlan.standardAmount}
                onChange={(e) => updatePlanField('standardAmount', e.target.value)}
              />
            </Field>

            <Field label="Hạn nộp" required error={planFieldErrors.dueDate}>
              <Input
                name="dueDate"
                type="date"
                value={newPlan.dueDate}
                onChange={(e) => updatePlanField('dueDate', e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Năm học" required error={planFieldErrors.academicYear}>
              <Input
                name="academicYear"
                type="text"
                placeholder="VD: 2026 - 2027"
                value={newPlan.academicYear}
                onChange={(e) => updatePlanField('academicYear', e.target.value)}
              />
            </Field>

            <Field label="Học kỳ" required>
              <Select
                name="semester"
                value={newPlan.semester}
                onChange={(e) => updatePlanField('semester', e.target.value)}
              >
                <option value="Học kỳ I">Học kỳ I</option>
                <option value="Học kỳ II">Học kỳ II</option>
                <option value="Cả năm">Cả năm</option>
              </Select>
            </Field>

            <Field label="Phạm vi áp dụng" required error={planFieldErrors.gradeLevel}>
              <Select
                id="portal-fee-grade"
                name="gradeLevel"
                value={newPlan.gradeLevel}
                onChange={(e) => updatePlanField('gradeLevel', e.target.value)}
              >
                <option value="" disabled>Chọn phạm vi</option>
                <option value="Toàn trường">Toàn trường</option>
                {Array.from({ length: 12 }, (_, i) => `Khối ${i + 1}`).map((grade) => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Mô tả chi tiết">
            <Textarea
              name="description"
              rows={2}
              value={newPlan.description}
              onChange={(e) => updatePlanField('description', e.target.value)}
              placeholder="Ghi chú nội dung thu dành cho phụ huynh và học sinh (không bắt buộc)..."
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
};
