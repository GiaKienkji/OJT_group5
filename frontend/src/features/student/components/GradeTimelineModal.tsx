import React, { useState, useEffect } from 'react';
import { X, History, Search, UserCheck, ArrowRight, Clock } from 'lucide-react';
import { GradeUpdateLog } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface GradeTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GradeTimelineModal: React.FC<GradeTimelineModalProps> = ({ isOpen, onClose }) => {
  const [logs, setLogs] = useState<GradeUpdateLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedComponent, setSelectedComponent] = useState<string>('all');

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen]);

  const loadHistory = async () => {
    try {
      setIsLoading(true);
      const data = await studentApi.getGradeUpdateHistory();
      setLogs(data);
    } catch (err) {
      console.error('Failed to load grade update history', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      log.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.subjectCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.updatedBy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.note && log.note.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesComponent =
      selectedComponent === 'all' ||
      (selectedComponent === 'ck' && log.gradeComponent.toLowerCase().includes('cuối kỳ')) ||
      (selectedComponent === 'gk' && log.gradeComponent.toLowerCase().includes('giữa kỳ')) ||
      (selectedComponent === 'tx' && log.gradeComponent.toLowerCase().includes('thường xuyên')) ||
      (selectedComponent === 'phuc_khao' && log.gradeComponent.toLowerCase().includes('phúc khảo'));

    return matchesSearch && matchesComponent;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Lịch Sử Cập Nhật & Công Bố Điểm Số
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {logs.length} bản ghi
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Minh bạch lịch sử vào điểm, điều chỉnh điểm sau phúc khảo từ giáo viên bộ môn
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

        {/* Filter bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo môn học, giáo viên hoặc ghi chú..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'ck', label: 'Cuối kỳ' },
              { id: 'gk', label: 'Giữa kỳ' },
              { id: 'tx', label: 'Thường xuyên' },
              { id: 'phuc_khao', label: 'Phúc khảo' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedComponent(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                  selectedComponent === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Timeline Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              Không tìm thấy bản ghi cập nhật điểm nào phù hợp.
            </div>
          ) : (
            <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
              {filteredLogs.map(log => {
                const isDispute = log.gradeComponent.toLowerCase().includes('phúc khảo');

                return (
                  <div key={log.id} className="relative group">
                    {/* Node circle */}
                    <div className={`absolute -left-6 top-1.5 w-4 h-4 rounded-full border-2 bg-white dark:bg-slate-900 transition-colors ${
                      isDispute
                        ? 'border-purple-500 ring-4 ring-purple-100 dark:ring-purple-950/50'
                        : 'border-indigo-500 ring-4 ring-indigo-100 dark:ring-indigo-950/50'
                    }`}></div>

                    {/* Content Card */}
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            {log.subjectName}
                          </span>
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                            isDispute
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                              : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          }`}>
                            {log.gradeComponent}
                          </span>
                        </div>

                        {/* Score Badge */}
                        <div className="flex items-center gap-2">
                          {log.oldScore && log.oldScore !== '—' && (
                            <span className="text-xs text-slate-400 line-through">
                              {log.oldScore}
                            </span>
                          )}
                          {log.oldScore && log.oldScore !== '—' && (
                            <ArrowRight className="w-3 h-3 text-slate-400" />
                          )}
                          <span className="text-xs font-black px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {log.newScore}
                          </span>
                        </div>
                      </div>

                      {/* Note / Teacher info */}
                      {log.note && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mb-2 leading-relaxed">
                          {log.note}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400 dark:text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                          <span>{log.updatedBy}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{log.updatedAtFormatted}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
