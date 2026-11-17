import React from 'react';
import { 
  Download, 
  PieChart, 
  CheckCircle2, 
  TrendingUp, 
  FileSpreadsheet
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';

export const SchoolReportsPage: React.FC = () => {
  const { showToast } = useToast();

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
      link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Đã xuất báo cáo ${filename}.csv thành công!`, 'success');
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
      'Tien_do_nhap_diem_HK1',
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
      'Bao_cao_thu_hoc_phi_HK1',
      ['Khoản thu', 'Dự kiến thu (VNĐ)', 'Thực tế đã thu (VNĐ)', 'Công nợ còn lại (VNĐ)', 'Tỷ lệ thu (%)'],
      [
        ['Học phí chính khóa HK I', '1,700,000,000', '1,615,000,000', '85,000,000', 95.0],
        ['Học phí 2 buổi / CLB chiều', '850,000,000', '765,000,000', '85,000,000', 90.0],
        ['Bảo hiểm y tế học sinh', '380,000,000', '350,000,000', '30,000,000', 92.1],
        ['Kinh phí nước uống & ấn phẩm', '270,000,000', '120,000,000', '150,000,000', 44.4],
        ['TỔNG CỘNG', '3,200,000,000', '2,850,000,000', '350,000,000', 89.1]
      ]
    );
  };

  return (
    <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Báo cáo Hoạt động Toàn trường & Niên khóa</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dữ liệu tổng hợp chuyên cần học sinh, tiến độ vào sổ điểm điện tử của giáo viên và tình hình thu học phí học kỳ.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { exportAttendance(); exportGrades(); exportFinance(); }}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Xuất toàn bộ báo cáo Excel</span>
          </button>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Chuyên cần & Tỷ lệ Đi học</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Tỷ lệ chuyên cần trung bình toàn trường tuần 12 đạt <strong className="text-slate-800">98.4%</strong>. Khối 12 đạt tỷ lệ cao nhất (98.9%).
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5 font-medium">
              <div className="flex justify-between text-slate-600">
                <span>Khối 10:</span>
                <span className="font-bold text-blue-600">98.6%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Khối 11:</span>
                <span className="font-bold text-blue-600">97.5%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Khối 12:</span>
                <span className="font-bold text-blue-600">98.9%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600">
            <span className="text-slate-400 font-normal">Tuần 12 • Học kỳ I</span>
            <button 
              onClick={exportAttendance}
              className="flex items-center gap-1 hover:underline text-indigo-600 font-semibold"
            >
              <FileSpreadsheet className="w-4 h-4" /> 
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>

        {/* Grades Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Tiến độ Nhập điểm & Đào tạo</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Toàn trường đã hoàn thành <strong className="text-slate-800">88.0%</strong> cột điểm kiểm tra thường xuyên. Tổ Toán - Tin đã khóa 100%.
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5 font-medium">
              <div className="flex justify-between text-slate-600">
                <span>Tổ Toán - Tin:</span>
                <span className="font-bold text-emerald-600">100%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tổ Ngữ văn:</span>
                <span className="font-bold text-emerald-600">95.0%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tổ KHTN:</span>
                <span className="font-bold text-amber-600">87.5%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600">
            <span className="text-slate-400 font-normal">Đợt 1 • Tháng 11</span>
            <button 
              onClick={exportGrades}
              className="flex items-center gap-1 hover:underline text-indigo-600 font-semibold"
            >
              <FileSpreadsheet className="w-4 h-4" /> 
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>

        {/* Finance Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <PieChart className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Thu Học phí & Tài chính</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Tổng thu học kỳ I đạt <strong className="text-slate-800">2.85 tỷ / 3.20 tỷ VNĐ</strong> (đạt 89.1%). Các trường hợp nợ đã được gửi thư nhắc.
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5 font-medium">
              <div className="flex justify-between text-slate-600">
                <span>Học phí chính khóa:</span>
                <span className="font-bold text-indigo-600">95.0%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Lớp nâng cao / CLB:</span>
                <span className="font-bold text-indigo-600">90.0%</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Bảo hiểm Y tế:</span>
                <span className="font-bold text-indigo-600">92.1%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600">
            <span className="text-slate-400 font-normal">Học kỳ I • 2025-2026</span>
            <button 
              onClick={exportFinance}
              className="flex items-center gap-1 hover:underline text-indigo-600 font-semibold"
            >
              <FileSpreadsheet className="w-4 h-4" /> 
              <span>Tải file Excel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
