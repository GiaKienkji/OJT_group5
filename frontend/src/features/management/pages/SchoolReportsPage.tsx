import React, { useState } from 'react';
import { 
  Download, 
  PieChart, 
  CheckCircle2, 
  TrendingUp, 
  FileSpreadsheet,
  Calendar,
  Filter
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';

export const SchoolReportsPage: React.FC = () => {
  const { showToast } = useToast();

  // MGT-34: Bộ lọc Năm học & Học kỳ
  const [selectedYear, setSelectedYear] = useState('2025-2026');
  const [selectedSemester, setSelectedSemester] = useState('HK1');

  const handleExportCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    try {
      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(r => r.map(val => `"${val}"`).join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}_${selectedYear}_${selectedSemester}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Đã xuất báo cáo ${filename} [${selectedYear} - ${selectedSemester}] thành công!`, 'success');
    } catch {
      showToast('Lỗi khi xuất file báo cáo', 'error');
    }
  };

  const exportAttendance = () => {
    handleExportCSV(
      'Bao_cao_chuyen_can_THPT_SOMS',
      ['Khối lớp', 'Tổng số HS', 'Hiện diện', 'Vắng có phép', 'Vắng không phép', 'Tỷ lệ chuyên cần (%)'],
      [
        ['Khối 10 (8 lớp)', 280, 276, 3, 1, 98.6],
        ['Khối 11 (8 lớp)', 285, 278, 6, 1, 97.5],
        ['Khối 12 (8 lớp)', 285, 282, 3, 0, 98.9],
        ['Toàn trường (24 lớp)', 850, 836, 12, 2, 98.4]
      ]
    );
  };

  const exportGrades = () => {
    handleExportCSV(
      'Tien_do_nhap_diem',
      ['Tổ chuyên môn', 'Số lượng GV', 'Số cột điểm quy định', 'Đã nhập', 'Tiến độ (%)', 'Tình trạng'],
      [
        ['Tổ Toán - Tin', 12, 48, 48, 100, 'Đã hoàn thành'],
        ['Tổ Ngữ văn', 10, 40, 38, 95.0, 'Đang khóa sổ'],
        ['Tổ Ngoại ngữ (Tiếng Anh)', 11, 44, 42, 95.5, 'Đang khóa sổ'],
        ['Tổ Khoa học Tự nhiên', 14, 56, 49, 87.5, 'Cần nhắc nhở trước 20/11'],
        ['Tổ Khoa học Xã hội', 11, 44, 40, 90.9, 'Đang khóa sổ']
      ]
    );
  };

  const exportFinance = () => {
    handleExportCSV(
      'Bao_cao_thu_hoc_phi',
      ['Khoản thu', 'Dự kiến thu (VNĐ)', 'Thực tế đã thu (VNĐ)', 'Công nợ còn lại (VNĐ)', 'Tỷ lệ thu (%)'],
      [
        ['Học phí chính khóa', '1,700,000,000', '1,615,000,000', '85,000,000', 95.0],
        ['Học phí 2 buổi / CLB chiều', '850,000,000', '765,000,000', '85,000,000', 90.0],
        ['Bảo hiểm y tế học sinh', '380,000,000', '350,000,000', '30,000,000', 92.1],
        ['Kinh phí nước uống & ấn phẩm', '270,000,000', '120,000,000', '150,000,000', 44.4],
        ['TỔNG CỘNG', '3,200,000,000', '2,850,000,000', '350,000,000', 89.1]
      ]
    );
  };

  const getSemesterLabel = () => {
    if (selectedSemester === 'HK1') return 'Học kỳ I';
    if (selectedSemester === 'HK2') return 'Học kỳ II';
    return 'Cả năm học';
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Controls (MGT-34) */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Báo cáo Hoạt động Toàn trường & Niên khóa</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dữ liệu tổng hợp chuyên cần học sinh, tiến độ vào sổ điểm điện tử của giáo viên và tình hình thu học phí học kỳ.
          </p>
        </div>

        {/* MGT-34: BỘ LỌC NĂM HỌC VÀ HỌC KỲ */}
        <div className="flex items-center gap-2.5 flex-wrap w-full lg:w-auto bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-1.5 px-2">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[11px] font-bold text-slate-600">Kỳ báo cáo (MGT-34):</span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                showToast(`Đã chuyển báo cáo sang Năm học ${e.target.value}`, 'info');
              }}
              className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-blue-500"
            >
              <option value="2025-2026">Năm học 2025 - 2026</option>
              <option value="2026-2027">Năm học 2026 - 2027</option>
            </select>

            <select
              value={selectedSemester}
              onChange={(e) => {
                setSelectedSemester(e.target.value);
                showToast(`Đã lọc báo cáo theo ${e.target.value === 'HK1' ? 'Học kỳ I' : e.target.value === 'HK2' ? 'Học kỳ II' : 'Cả năm'}`, 'info');
              }}
              className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-blue-500"
            >
              <option value="HK1">Học kỳ I</option>
              <option value="HK2">Học kỳ II</option>
              <option value="ALL">Cả năm học</option>
            </select>
          </div>

          <button
            onClick={() => { exportAttendance(); exportGrades(); exportFinance(); }}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ml-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất toàn bộ Excel</span>
          </button>
        </div>
      </div>

      {/* Notice Banner Showing Filter Status */}
      <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-4 flex items-center justify-between text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            Đang hiển thị thống kê tổng hợp cho: <strong className="font-bold">Năm học {selectedYear}</strong> • <strong className="font-bold">{getSemesterLabel()}</strong>
          </span>
        </div>
        <span className="text-[11px] text-blue-700 font-mono">Dữ liệu kết xuất tự động</span>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center" aria-hidden="true">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold tabular-nums border border-blue-100">
                TB: 98,4%
              </span>
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Chuyên cần &amp; Tỷ lệ Đi học</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tỷ lệ chuyên cần trung bình toàn trường trong {getSemesterLabel()} đạt <strong className="text-slate-900 tabular-nums">98,4%</strong>. Khối 12 đạt tỷ lệ cao nhất (98,9%).
              </p>
            </div>

            <div className="bg-slate-50/90 p-3.5 rounded-2xl border border-slate-100 text-xs space-y-2.5 font-medium">
              {[
                { label: 'Khối 10 (8 lớp)', pct: 98.6, color: 'bg-blue-600', text: 'text-blue-700' },
                { label: 'Khối 11 (8 lớp)', pct: 97.5, color: 'bg-blue-500', text: 'text-blue-700' },
                { label: 'Khối 12 (8 lớp)', pct: 98.9, color: 'bg-emerald-600', text: 'text-emerald-700' }
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>{row.label}</span>
                    <span className={`font-bold tabular-nums ${row.text}`}>{row.pct.toFixed(1).replace('.', ',')}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 font-normal tabular-nums">{getSemesterLabel()} • {selectedYear}</span>
            <button
              type="button"
              onClick={exportAttendance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>

        {/* Grades Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center" aria-hidden="true">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold tabular-nums border border-emerald-100">
                Đạt: 88,0%
              </span>
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Tiến độ Nhập điểm &amp; Đào tạo</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Toàn trường đã hoàn thành <strong className="text-slate-900 tabular-nums">88,0%</strong> cột điểm kiểm tra thường xuyên. Tổ Toán - Tin đã khóa sổ 100%.
              </p>
            </div>

            <div className="bg-slate-50/90 p-3.5 rounded-2xl border border-slate-100 text-xs space-y-2.5 font-medium">
              {[
                { label: 'Tổ Toán - Tin', pct: 100, suffix: '100% (Khóa sổ)', color: 'bg-emerald-600', text: 'text-emerald-700' },
                { label: 'Tổ Ngữ văn', pct: 95.0, suffix: '95,0%', color: 'bg-emerald-500', text: 'text-emerald-700' },
                { label: 'Tổ KHTN', pct: 87.5, suffix: '87,5%', color: 'bg-amber-500', text: 'text-amber-700' }
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>{row.label}</span>
                    <span className={`font-bold tabular-nums ${row.text}`}>{row.suffix}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 font-normal tabular-nums">{getSemesterLabel()} • {selectedYear}</span>
            <button
              type="button"
              onClick={exportGrades}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>

        {/* Finance Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 flex flex-col justify-between hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center" aria-hidden="true">
                <PieChart className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold tabular-nums border border-purple-100">
                Thu: 89,1%
              </span>
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Thu Học phí &amp; Tài chính</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tổng thu đạt <strong className="text-slate-900 tabular-nums">2,85 tỷ / 3,20 tỷ VNĐ</strong> (đạt 89,1%). Các trường hợp nợ đã được gửi thư nhắc tự động.
              </p>
            </div>

            <div className="bg-slate-50/90 p-3.5 rounded-2xl border border-slate-100 text-xs space-y-2.5 font-medium">
              {[
                { label: 'Học phí chính khóa', pct: 95.0, color: 'bg-purple-600', text: 'text-purple-700' },
                { label: 'Lớp nâng cao / CLB', pct: 90.0, color: 'bg-blue-600', text: 'text-blue-700' },
                { label: 'Bảo hiểm Y tế', pct: 92.1, color: 'bg-teal-600', text: 'text-teal-700' }
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-slate-700">
                    <span>{row.label}</span>
                    <span className={`font-bold tabular-nums ${row.text}`}>{row.pct.toFixed(1).replace('.', ',')}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 font-normal tabular-nums">{getSemesterLabel()} • {selectedYear}</span>
            <button
              type="button"
              onClick={exportFinance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
