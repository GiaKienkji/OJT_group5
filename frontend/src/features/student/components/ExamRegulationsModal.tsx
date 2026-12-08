import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, CheckSquare, Square, Search, AlertTriangle, BookOpen, CheckCircle2, Calculator, Info } from 'lucide-react';
import { ExamRegulations } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface ExamRegulationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CHECKLIST_STORAGE_KEY = 'soms_student_exam_checklist_v1';

export const ExamRegulationsModal: React.FC<ExamRegulationsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'checklist' | 'regulations' | 'calculators'>('checklist');
  const [regulations, setRegulations] = useState<ExamRegulations | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [checkedItemIds, setCheckedItemIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set(['c1', 'c2']);
    } catch {
      return new Set(['c1', 'c2']);
    }
  });
  const [calcSearch, setCalcSearch] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      loadRegulations();
    }
  }, [isOpen]);

  const loadRegulations = async () => {
    try {
      setIsLoading(true);
      const data = await studentApi.getExamRegulations();
      setRegulations(data);
    } catch (err) {
      console.error('Failed to load exam regulations', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCheck = (id: string) => {
    setCheckedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  if (!isOpen) return null;

  const checklistItems = regulations?.checklist || [];
  const completedCount = checklistItems.filter(item => checkedItemIds.has(item.id)).length;
  const totalCount = checklistItems.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredCalculators = (regulations?.approvedCalculators || []).filter(c =>
    c.toLowerCase().includes(calcSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-50/60 to-orange-50/40 dark:from-amber-950/20 dark:to-orange-950/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Quy Chế Phòng Thi &amp; Danh Mục Dụng Cụ
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                  Chuẩn Bộ GD&amp;ĐT
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lưu ý quan trọng và danh sách kiểm tra vật dụng trước khi bước vào phòng thi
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

        {/* Tab Selector */}
        <div className="flex items-center gap-2 px-6 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'checklist'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Checklist mang đồ ({completedCount}/{totalCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('regulations')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'regulations'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Quy chế &amp; Cấm mang</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calculators')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'calculators'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Máy tính bỏ túi hợp chuẩn</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
            </div>
          ) : (
            <>
              {/* TAB 1: CHECKLIST TƯƠNG TÁC */}
              {activeTab === 'checklist' && (
                <div className="space-y-4">
                  {/* Progress bar */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Mức độ chuẩn bị đồ dự thi:
                      </span>
                      <span className="font-extrabold text-amber-600 dark:text-amber-400">
                        {completedCount} / {totalCount} vật dụng ({progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    {progressPercent === 100 && (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tuyệt vời! Bạn đã chuẩn bị đầy đủ mọi vật dụng cần thiết trước ngày thi.</span>
                      </div>
                    )}
                  </div>

                  {/* Checklist Items List */}
                  <div className="space-y-2.5">
                    {checklistItems.map(item => {
                      const isChecked = checkedItemIds.has(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => toggleCheck(item.id)}
                          className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                            isChecked
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            className="mt-0.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={`text-sm font-bold ${isChecked ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-100'}`}>
                                {item.title}
                              </span>
                              {item.isMandatory && (
                                <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                  Bắt buộc
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: QUY CHẾ & VẬT DỤNG CẤM */}
              {activeTab === 'regulations' && (
                <div className="space-y-4">
                  {/* Prohibited Alert Card */}
                  <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30">
                    <h3 className="text-xs font-black text-rose-800 dark:text-rose-300 flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      CÁC VẬT DỤNG NGHIÊM CẤM MANG VÀO PHÒNG THI (XỬ LÝ ĐÌNH CHỈ THI)
                    </h3>
                    <ul className="space-y-1.5 text-xs text-rose-900 dark:text-rose-200">
                      {(regulations?.prohibitedItems || []).map((p, idx) => (
                        <li key={idx} className="flex items-start gap-2 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 flex-shrink-0"></span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* General Rules Card */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-3">
                      <Info className="w-4 h-4 text-blue-500" />
                      Quy định chung trong thời gian làm bài thi:
                    </h3>
                    <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                      {(regulations?.generalRules || []).map((rule, idx) => (
                        <li key={idx} className="pl-1">
                          <span className="font-normal">{rule}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {/* TAB 3: MÁY TÍNH BỎ TÚI HỢP CHUẨN */}
              {activeTab === 'calculators' && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm kiểm tra dòng máy tính của bạn (fx-580, fx-880, Vinacal...)..."
                      value={calcSearch}
                      onChange={e => setCalcSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredCalculators.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start gap-2.5"
                      >
                        <Calculator className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {c}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                    * Thí sinh chỉ được sử dụng máy tính không có chức năng soạn thảo văn bản, không có thẻ nhớ và không có khả năng thu phát sóng điện từ. Cán bộ coi thi sẽ kiểm tra nắp và thân máy trước giờ phát đề.
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
