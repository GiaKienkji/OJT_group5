import React from 'react';
import { X, MapPin, DoorOpen, CheckCircle2 } from 'lucide-react';
import { ExamItem } from '../types/student.types';

interface ExamSeatMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: ExamItem | null;
  studentName?: string;
}

export const ExamSeatMapModal: React.FC<ExamSeatMapModalProps> = ({
  isOpen,
  onClose,
  exam,
  studentName = 'Nguyễn Minh Anh'
}) => {
  if (!isOpen || !exam) return null;

  const totalSeats = exam.totalSeats || 24;
  const mySeat = exam.seatNumber || 12;
  const mySbd = exam.studentIdNumber || '230145';

  // Generate 24 seats arranged in 4 columns x 6 rows (standard VN high school exam room)
  // Columns: Dãy 1, Dãy 2, Lối đi, Dãy 3, Dãy 4
  const seats = Array.from({ length: totalSeats }, (_, i) => {
    const seatNo = i + 1;
    const isMe = seatNo === mySeat;
    // Generated SBD around student
    const baseNum = 230145 - mySeat;
    const sbd = `${baseNum + seatNo}`;
    return {
      seatNo,
      sbd,
      isMe
    };
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-50/60 to-indigo-50/40 dark:from-blue-950/30 dark:to-indigo-950/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Sơ Đồ Phòng Thi &amp; Vị Trí Chỗ Ngồi
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                  Phòng: {exam.roomName}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Môn thi: <strong className="text-slate-700 dark:text-slate-200">{exam.subjectName}</strong> ({exam.examType}) • {exam.roomLocation || 'Dãy nhà A'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-6 py-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex flex-col">
            <span className="text-slate-400 text-[11px]">Số báo danh (SBD):</span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">{mySbd}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-400 text-[11px]">Vị trí bàn ngồi:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">Bàn số {mySeat} / {totalSeats}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-400 text-[11px]">Giờ vào phòng:</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{exam.gateOpenTime || '07:15'} (Làm bài {exam.startExamTime || '07:30'})</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-400 text-[11px]">Cán bộ coi thi:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 truncate" title={`${exam.invigilator1 || exam.invigilator} & ${exam.invigilator2 || 'Cô Nguyễn Hoàng Yến'}`}>
              {exam.invigilator1 || exam.invigilator || 'Thầy Trần Đức Nam'}
            </span>
          </div>
        </div>

        {/* Room Schematic Layout */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/50 dark:bg-slate-800/20">
            {/* Top: Blackboard & Teacher podium */}
            <div className="relative mb-8 pb-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
              {/* Door */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                <DoorOpen className="w-4 h-4 text-amber-600" />
                <span>Cửa ra vào</span>
              </div>

              {/* Podium & Board */}
              <div className="flex flex-col items-center">
                <div className="w-56 h-7 rounded-md bg-slate-800 dark:bg-slate-700 text-white text-[11px] font-bold flex items-center justify-center tracking-wider shadow-xs">
                  BẢNG ĐEN / PHÒNG THI {exam.roomName}
                </div>
                <div className="w-28 h-5 mt-1 rounded bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 text-[10px] text-amber-800 dark:text-amber-300 font-medium flex items-center justify-center">
                  Bục giảng &amp; Bàn CBCT
                </div>
              </div>

              {/* CBCT Tag */}
              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                <div>CBCT 1: <strong>{exam.invigilator1 || exam.invigilator || 'Thầy Nam'}</strong></div>
                <div>CBCT 2: <strong>{exam.invigilator2 || 'Cô Yến'}</strong></div>
              </div>
            </div>

            {/* Desks Grid (4 Columns x 6 Rows) */}
            <div className="space-y-3">
              <div className="text-center text-xs text-slate-400 font-medium mb-2">
                ↓ Hướng nhìn từ bục giảng xuống các dãy bàn ↓
              </div>

              <div className="grid grid-cols-4 gap-3 max-w-xl mx-auto">
                {seats.map((s) => {
                  if (s.isMe) {
                    return (
                      <div
                        key={s.seatNo}
                        className="relative p-2.5 rounded-xl bg-blue-600 text-white border-2 border-blue-400 shadow-md shadow-blue-500/30 flex flex-col items-center justify-center text-center transform scale-105 ring-4 ring-blue-100 dark:ring-blue-950/60"
                      >
                        <span className="absolute -top-2 px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 text-[9px] font-black uppercase tracking-wider">
                          Bạn ở đây
                        </span>
                        <div className="text-xs font-black">Bàn {s.seatNo}</div>
                        <div className="font-mono text-[10px] text-blue-100 font-bold">{s.sbd}</div>
                        <div className="text-[9px] text-blue-100 truncate max-w-[80px]">{studentName}</div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={s.seatNo}
                      className="p-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 flex flex-col items-center justify-center text-center hover:border-slate-300 transition-colors shadow-2xs"
                    >
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Bàn {s.seatNo}</div>
                      <div className="font-mono text-[10px] text-slate-400">{s.sbd}</div>
                      <div className="text-[9px] text-slate-400">Thí sinh</div>
                    </div>
                  );
                })}
              </div>

              <div className="text-center text-xs text-slate-400 font-medium pt-3 border-t border-slate-200/60 dark:border-slate-700/60">
                Cuối phòng thi • Cửa sổ thoáng khí
              </div>
            </div>
          </div>

          {/* Quick Notice Box */}
          <div className="p-4 rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-950/20 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <div className="font-bold text-slate-900 dark:text-slate-100">
                Lưu ý quan trọng khi vào phòng thi {exam.roomName}:
              </div>
              <p>
                Thí sinh ngồi đúng bàn số <strong>{mySeat}</strong> (đã dán nhãn SBD <strong>{mySbd}</strong>). Sau khi ổn định chỗ ngồi, kiểm tra mặt bàn không có chữ viết và để Thẻ học sinh / CCCD ở góc trái bàn để Cán bộ coi thi đối chiếu.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="text-xs text-slate-500">
            * Sơ đồ chỗ ngồi được niêm yết chính thức bởi Hội đồng thi THPT Chuyên “Học Lại”.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
