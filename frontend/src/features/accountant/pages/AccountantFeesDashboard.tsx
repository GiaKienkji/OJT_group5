import React, { useEffect, useState } from 'react';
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
  BarChart3,
  AlertTriangle
} from 'lucide-react';
import { accountantApi } from '../services/accountantApi';
import {
  AccountantFeeCategory,
  AccountantFeeOverview,
  AccountantFeePlan
} from '../types/accountant.types';
import { StudentFeeExemptionRequest } from '../../student/types/student.types';

export const AccountantFeesDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'records' | 'exemptions' | 'plans'>('records');
  const [overview, setOverview] = useState<AccountantFeeOverview | null>(null);
  const [exemptions, setExemptions] = useState<StudentFeeExemptionRequest[]>([]);
  const [categories, setCategories] = useState<AccountantFeeCategory[]>([]);
  const [plans, setPlans] = useState<AccountantFeePlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionAlert, setActionAlert] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exemptionStatusFilter, setExemptionStatusFilter] = useState('all');

  // Create Plan Form
  const [showNewPlanForm, setShowNewPlanForm] = useState(false);
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [isSendingReminders, setIsSendingReminders] = useState(false);
  const [newPlan, setNewPlan] = useState({
    feeCategoryId: '',
    title: '',
    academicYear: '',
    semester: 'Học kỳ I',
    gradeLevel: '',
    standardAmount: 500000,
    dueDate: '',
    description: ''
  });

  const formatVND = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`;

  const showToast = (msg: string) => {
    setActionAlert(msg);
    setTimeout(() => setActionAlert(null), 4500);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ov, ex, cats, pl] = await Promise.all([
        accountantApi.getOverview({ status: statusFilter, search: searchTerm }),
        accountantApi.getAllExemptions(exemptionStatusFilter),
        accountantApi.getCategories(),
        accountantApi.getFeePlans()
      ]);
      setOverview(ov);
      setExemptions(ex);
      setCategories(cats);
      setPlans(pl);
      if (cats.length > 0 && !newPlan.feeCategoryId) {
        setNewPlan(prev => ({ ...prev, feeCategoryId: cats[0].id }));
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu Kế toán:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, exemptionStatusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleManualCashPay = async (recordId: string, title: string) => {
    if (!window.confirm(`Xác nhận đã thu tiền mặt tại quầy cho khoản "${title}" và xuất biên lai điện tử?`)) {
      return;
    }
    try {
      const updated = await accountantApi.confirmManualPayment(recordId, 'Thu trực tiếp tại Phòng Kế toán');
      showToast(`Đã gạch nợ thành công "${title}" (Biên lai: ${updated.receiptCode}).`);
      await loadData();
    } catch (err: any) {
      alert(err?.message || 'Không thể gạch nợ lúc này.');
    }
  };

  const handleReviewExemption = async (id: string, approve: boolean) => {
    const notes = window.prompt(
      approve ? 'Nhập ghi chú phê duyệt hồ sơ NĐ 81:' : 'Nhập lý do từ chối hồ sơ:',
      approve ? 'Hồ sơ minh chứng hợp lệ theo Nghị định 81/2021/NĐ-CP.' : 'Hồ sơ chưa đầy đủ giấy tờ xác minh.'
    );
    if (notes === null) return;

    try {
      const res = await accountantApi.reviewExemption(id, {
        approve,
        reviewNotes: notes
      });
      showToast(res.message);
      await loadData();
    } catch (err: any) {
      alert(err?.message || 'Không thể xử lý hồ sơ.');
    }
  };

  const handleSendReminders = async () => {
    setIsSendingReminders(true);
    try {
      const res = await accountantApi.sendReminders();
      showToast(res.message);
    } catch (err: any) {
      alert(err?.message || 'Không thể gửi nhắc nợ tự động.');
    } finally {
      setIsSendingReminders(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlan.title.trim() || newPlan.standardAmount <= 0) {
      alert('Vui lòng nhập đầy đủ tên đợt thu và số tiền.');
      return;
    }
    setIsCreatingPlan(true);
    try {
      await accountantApi.createFeePlan({
        ...newPlan,
        dueDate: new Date(newPlan.dueDate).toISOString()
      });
      setShowNewPlanForm(false);
      setNewPlan(prev => ({ ...prev, title: '', description: '' }));
      showToast('Đã phát hành đợt thu mới và đồng bộ công nợ cho học sinh.');
      await loadData();
    } catch (err: any) {
      alert(err?.message || 'Không thể tạo đợt thu mới.');
    } finally {
      setIsCreatingPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      {actionAlert && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionAlert}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Tổng phải thu</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">
            {overview ? formatVND(overview.totalExpected) : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">{overview?.totalRecordsCount ?? 0} khoản thu phát hành</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Đã thu thực tế</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-emerald-600">
            {overview ? formatVND(overview.totalCollected) : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">{overview?.paidRecordsCount ?? 0} khoản đã hoàn tất</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Công nợ còn lại</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-black text-rose-600">
            {overview ? formatVND(overview.totalOutstanding) : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Chờ thanh toán / gạch nợ</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Hồ sơ NĐ 81 chờ duyệt</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-600">
            {overview?.pendingExemptionsCount ?? 0} hồ sơ
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Miễn giảm chính sách</div>
        </div>
      </div>

      {/* Phase 3: Tiến độ thu theo danh mục & Công cụ tự động hóa */}
      {overview && overview.categoryBreakdown && overview.categoryBreakdown.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0B4F8A]" />
              <h3 className="font-bold text-slate-900 text-sm">Tiến độ thu chi theo danh mục</h3>
              {overview.overdueRecordsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{overview.overdueRecordsCount} khoản quá hạn</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSendReminders}
                disabled={isSendingReminders}
                className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSendingReminders ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                <span>Gửi nhắc nợ tự động</span>
              </button>

              <button
                type="button"
                onClick={() => void accountantApi.exportCsv({ status: statusFilter, search: searchTerm }).catch(() => showToast("Không xuất được báo cáo."))}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất báo cáo Excel (CSV)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {overview.categoryBreakdown.map((cat) => {
              const pct = cat.totalExpected > 0
                ? Math.min(100, Math.round((cat.totalCollected / cat.totalExpected) * 100))
                : 0;
              return (
                <div key={cat.category} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{cat.categoryLabel}</span>
                    <span className="font-black text-[#0B4F8A]">{pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B4F8A] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Đã thu: {formatVND(cat.totalCollected)}</span>
                    <span>Còn: {formatVND(cat.totalOutstanding)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('records')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'records'
              ? 'bg-[#0B4F8A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Banknote className="w-4 h-4" />
          <span>Công nợ &amp; Gạch nợ tại quầy</span>
        </button>

        <button
          onClick={() => setActiveTab('exemptions')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'exemptions'
              ? 'bg-[#0B4F8A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Duyệt hồ sơ Miễn giảm (NĐ 81)</span>
          {(overview?.pendingExemptionsCount ?? 0) > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">
              {overview?.pendingExemptionsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('plans')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'plans'
              ? 'bg-[#0B4F8A] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Đợt thu &amp; Biểu phí</span>
        </button>
      </div>

      {isLoading ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B4F8A]" />
          <span>Đang đồng bộ dữ liệu kế toán...</span>
        </div>
      ) : activeTab === 'records' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm học sinh, khoản thu, mã biên lai..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Tìm
              </button>
            </form>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="unpaid">Chưa thanh toán</option>
              <option value="pending">Chưa đến hạn</option>
              <option value="paid">Đã thanh toán</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold">
                  <th className="py-2.5 px-3">Học sinh</th>
                  <th className="py-2.5 px-3">Khoản thu</th>
                  <th className="py-2.5 px-3">Học kỳ</th>
                  <th className="py-2.5 px-3 text-right">Phải nộp</th>
                  <th className="py-2.5 px-3 text-right">Miễn giảm</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                  <th className="py-2.5 px-3">Biên lai</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(overview?.records ?? []).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-semibold text-slate-900">{r.studentName}<div className="text-slate-500">{r.studentCode}</div></td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span>{r.title}</span>
                        {r.isOverdue && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                            Quá hạn
                          </span>
                        )}
                        {!r.isOverdue && r.isDueSoon && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">
                            Sắp đến hạn
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">Hạn: {r.dueDateFormatted}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{r.semester} ({r.academicYear})</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{formatVND(r.finalAmount)}{r.paidAmount > 0 && r.remainingAmount > 0 && <div>Còn {formatVND(r.remainingAmount)}</div>}</td>
                    <td className="py-3 px-3 text-right text-emerald-700 font-semibold">
                      {r.discountAmount > 0 ? `-${formatVND(r.discountAmount)}` : '0đ'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          r.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : r.status === 'pending'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.statusTextVi}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                      {r.receiptCode || '—'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {r.status !== 'paid' ? (
                        <button
                          onClick={() => handleManualCashPay(r.id, r.title)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Thu tiền mặt
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Đã hoàn tất</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'exemptions' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">
              Danh sách hồ sơ miễn giảm học phí (NĐ 81/2021/NĐ-CP)
            </h3>
            <select
              value={exemptionStatusFilter}
              onChange={(e) => setExemptionStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
            >
              <option value="all">Tất cả hồ sơ</option>
              <option value="pending">Chờ duyệt</option>
              <option value="approved">Đã phê duyệt</option>
              <option value="rejected">Từ chối</option>
            </select>
          </div>

          {exemptions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">Không có hồ sơ nào phù hợp.</div>
          ) : (
            <div className="space-y-3">
              {exemptions.map((req) => (
                <div key={req.id} className="p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{req.studentName} ({req.studentCode} - {req.className})</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
                          {req.policyType === 'gia_han' ? 'Gia hạn 15 ngày' : `Giảm ${req.discountPercentage}%`}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {req.policyTypeName} &bull; {req.academicYear} ({req.semester})
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleReviewExemption(req.id, true)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{req.policyType === 'gia_han' ? 'Duyệt gia hạn 15 ngày' : 'Phê duyệt & Cấn trừ'}</span>
                          </button>
                          <button
                            onClick={() => handleReviewExemption(req.id, false)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Từ chối</span>
                          </button>
                        </>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            req.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {req.statusTextVi}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1 text-slate-700">
                    <div><strong>Căn cứ:</strong> {req.reason}</div>
                    {req.attachmentFileName && (
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <FileText className="w-3.5 h-3.5 text-blue-500" />
                        <span>Minh chứng: </span>
                        {req.attachmentUrl && req.attachmentUrl.startsWith('/uploads/') ? (
                          <a
                            href={req.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                          >
                            <span>{req.attachmentFileName}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <strong>{req.attachmentFileName}</strong>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Đợt thu &amp; Biểu phí năm học</h3>
            <button
              onClick={() => setShowNewPlanForm(!showNewPlanForm)}
              className="px-3.5 py-2 rounded-xl bg-[#0B4F8A] hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Phát hành đợt thu mới</span>
            </button>
          </div>

          {showNewPlanForm && (
            <form onSubmit={handleCreatePlan} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Danh mục khoản thu</label>
                  <select
                    value={newPlan.feeCategoryId}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, feeCategoryId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tên đợt thu *</label>
                  <input
                    type="text"
                    value={newPlan.title}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="VD: Tiền ôn thi chuyên đề HKII"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mức thu (VNĐ) *</label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={newPlan.standardAmount}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, standardAmount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Năm học</label>
                  <input
                    type="text"
                    required placeholder="VD: 2026 – 2027" value={newPlan.academicYear}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, academicYear: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Học kỳ</label>
                  <select
                    value={newPlan.semester}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, semester: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Học kỳ I">Học kỳ I</option>
                    <option value="Học kỳ II">Học kỳ II</option>
                    <option value="Cả năm">Cả năm</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1" htmlFor="portal-fee-grade">Phạm vi</label>
                  <select
                    id="portal-fee-grade"
                    required value={newPlan.gradeLevel}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, gradeLevel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="" disabled>Chọn phạm vi</option>
                    <option>Toàn trường</option>
                    {Array.from({ length: 12 }, (_, i) => `Khối ${i + 1}`).map(grade => <option key={grade}>{grade}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hạn nộp</label>
                  <input
                    type="date"
                    required value={newPlan.dueDate}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewPlanForm(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isCreatingPlan}
                  className="px-4 py-2 rounded-xl bg-[#0B4F8A] text-white font-bold hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {isCreatingPlan ? 'Đang phát hành...' : 'Xác nhận phát hành'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {plans.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{p.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {p.categoryName} &bull; {p.semester} ({p.academicYear}) &bull; Hạn: {p.dueDateFormatted}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-black text-[#0B4F8A] text-sm">{formatVND(p.standardAmount)}</div>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                    Đang áp dụng
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
