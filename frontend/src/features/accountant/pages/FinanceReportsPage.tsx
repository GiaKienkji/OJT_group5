import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, DollarSign, Wallet, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  financeApi, LookupResult, FinanceReportResponse,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Stat, PrimaryButton, SecondaryButton,
  Select, Field, Input, fmtMoney, fmtDate, statusTone, statusLabel, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const FinanceReportsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('finance.manage');

  const [lookups, setLookups] = useState<LookupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [reportType, setReportType] = useState<'collection' | 'debt'>('collection');
  const [format, setFormat] = useState<'xlsx' | 'pdf'>('xlsx');
  const [academicYearId, setAcademicYearId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [classId, setClassId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [reportSummary, setReportSummary] = useState<FinanceReportResponse | null>(null);
  const [fetchingData, setFetchingData] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const lk = await financeApi.getLookups();
      setLookups(lk);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải được danh mục bộ lọc.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const buildFilters = (): Record<string, string> => {
    const filters: Record<string, string> = { reportType };
    if (academicYearId) filters.academicYearId = academicYearId;
    if (semesterId) filters.semesterId = semesterId;
    if (classId) filters.classId = classId;
    if (reportType === 'collection') {
      if (fromDate) filters.fromDate = fromDate;
      if (toDate) filters.toDate = toDate;
    }
    return filters;
  };

  const validateDateRange = (): boolean => {
    if (reportType === 'collection' && fromDate && toDate && fromDate > toDate) {
      setFormError('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return false;
    }
    setFormError('');
    return true;
  };

  const handleQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateDateRange()) return;
    setFetchingData(true);
    try {
      const res = await financeApi.getReports(buildFilters());
      setReportSummary(res);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Truy vấn báo cáo thất bại.', 'error');
    } finally {
      setFetchingData(false);
    }
  };

  const handleExport = async () => {
    if (!validateDateRange()) return;
    setExporting(true);
    try {
      const blob = await financeApi.exportReport({
        reportType,
        format,
        filters: buildFilters(),
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bao_cao_Tai_chinh_${reportType}_${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Đã xuất báo cáo thành công.');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Xuất báo cáo thất bại.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const yearNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const y of lookups?.academicYears ?? []) map.set(y.id, y.name);
    return map;
  }, [lookups]);

  const filteredSemesters = useMemo(() => {
    const items = lookups?.semesters ?? [];
    if (!academicYearId) return items;
    return items.filter((s) => s.academicYearId === academicYearId);
  }, [lookups, academicYearId]);

  const filteredClasses = useMemo(() => {
    const items = lookups?.classes ?? [];
    if (!academicYearId) return items;
    return items.filter((c) => c.academicYearId === academicYearId);
  }, [lookups, academicYearId]);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập báo cáo tài chính.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải dữ liệu bộ lọc báo cáo..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const rows = reportSummary?.rows || [];

  return (
    <div>
      <PageHeader
        title="Báo cáo Thu chi & Công nợ"
        subtitle="Báo cáo thu theo lớp, theo kỳ, tổng hợp công nợ và xuất file Excel/PDF"
        icon={<BarChart3 className="w-6 h-6" />}
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="p-6">
          <form noValidate onSubmit={handleQuery} className="space-y-4">
            {formError && <ErrorBox message={formError} />}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Loại báo cáo" required>
                <Select
                  value={reportType}
                  onChange={(e) => {
                    setReportType(e.target.value as 'collection' | 'debt');
                    setReportSummary(null);
                  }}
                >
                  <option value="collection">Báo cáo Thu học phí / Khoản phí</option>
                  <option value="debt">Báo cáo Tổng hợp Công nợ</option>
                </Select>
              </Field>

              <Field label="Năm học">
                <Select
                  value={academicYearId}
                  onChange={(e) => {
                    setAcademicYearId(e.target.value);
                    setSemesterId('');
                    setClassId('');
                  }}
                >
                  <option value="">Tất cả năm học</option>
                  {lookups?.academicYears?.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Học kỳ">
                <Select value={semesterId} onChange={(e) => setSemesterId(e.target.value)}>
                  <option value="">Tất cả học kỳ</option>
                  {filteredSemesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {academicYearId ? s.name : `${s.name} (${yearNameMap.get(s.academicYearId) || ''})`}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Lớp học">
                <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Tất cả các lớp</option>
                  {filteredClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {academicYearId ? `${c.code} - ${c.name}` : `${c.code} - ${c.name} (${yearNameMap.get(c.academicYearId) || ''})`}
                    </option>
                  ))}
                </Select>
              </Field>

              {reportType === 'collection' && (
                <>
                  <Field label="Từ ngày">
                    <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                  </Field>
                  <Field label="Đến ngày">
                    <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                  </Field>
                </>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <PrimaryButton type="submit" disabled={fetchingData}>
                  {fetchingData ? 'Đang truy vấn...' : 'Xem trước số liệu'}
                </PrimaryButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600">Định dạng:</span>
                <Select
                  aria-label="Định dạng tệp báo cáo"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'xlsx' | 'pdf')}
                  className="w-28 text-xs py-1"
                >
                  <option value="xlsx">Excel (.xlsx)</option>
                  <option value="pdf">PDF (.pdf)</option>
                </Select>
                <SecondaryButton type="button" onClick={handleExport} disabled={exporting}>
                  {exporting ? 'Đang xuất...' : `Xuất tệp ${format.toUpperCase()}`}
                </SecondaryButton>
              </div>
            </div>
          </form>
        </div>
      </Card>

      {reportSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <Stat label="Tổng phải thu" value={fmtMoney(reportSummary.totalDue)} icon={<DollarSign className="w-6 h-6" />} iconBg="bg-blue-50" tone="text-[#1877F2]" />
          <Stat label="Tổng đã thu" value={fmtMoney(reportSummary.totalPaid)} icon={<CheckCircle2 className="w-6 h-6" />} iconBg="bg-emerald-50" tone="text-emerald-600" />
          <Stat label="Tổng còn nợ" value={fmtMoney(reportSummary.totalDebt)} icon={<Wallet className="w-6 h-6" />} iconBg="bg-rose-50" tone="text-rose-600" />
        </div>
      )}

      {reportSummary && (
        <Card className="mt-6">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900">
              Kết quả xem trước ({rows.length} bản ghi)
            </h3>
            {rows.length > 100 && (
              <span className="text-xs font-medium text-slate-600">
                Hiển thị 100 bản ghi đầu tiên. Xuất Excel/PDF để xem toàn bộ.
              </span>
            )}
          </div>
          {rows.length === 0 ? (
            <Empty text="Không có bản ghi phù hợp điều kiện lọc." hint="Hãy mở rộng khoảng thời gian hoặc đặt lại bộ lọc Năm học / Lớp." />
          ) : (
            <TableWrap label="Bảng xem trước báo cáo tài chính">
              <table className="min-w-full text-xs border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Mã HS</Th>
                    <Th>Học sinh</Th>
                    <Th>Lớp</Th>
                    <Th>Khoản thu</Th>
                    <Th>Chiến dịch</Th>
                    <Th>Phải nộp</Th>
                    <Th>Đã nộp</Th>
                    <Th>Còn nợ</Th>
                    <Th>Hạn nộp</Th>
                    <Th>Trạng thái</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 100).map((row, idx) => {
                    const statusVal = String(row.status ?? '');
                    return (
                      <tr key={String(row.id ?? idx)} className="hover:bg-slate-50">
                        <Td className="font-mono text-xs">{String(row.studentCode ?? '-')}</Td>
                        <Td className="font-semibold text-slate-900">{String(row.studentName ?? '-')}</Td>
                        <Td>{String(row.className ?? '-')}</Td>
                        <Td>{String(row.feeName ?? '-')}</Td>
                        <Td>{String(row.campaignName ?? '-')}</Td>
                        <Td className="tabular-nums">{fmtMoney(row.amountDue as number | string | null)}</Td>
                        <Td className="text-emerald-700 font-medium tabular-nums">{fmtMoney(row.amountPaid as number | string | null)}</Td>
                        <Td className="text-red-700 font-semibold tabular-nums">{fmtMoney(row.balance as number | string | null)}</Td>
                        <Td className="tabular-nums">{fmtDate(row.dueDate as string | null)}</Td>
                        <Td><Badge tone={statusTone(statusVal)}>{statusLabel(statusVal)}</Badge></Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      )}
    </div>
  );
};
