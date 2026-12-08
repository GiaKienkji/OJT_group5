import React, { useState } from 'react';
import { AlertTriangle, Info, CheckCircle2, AlertOctagon, ChevronDown, ChevronUp, Sparkles, ArrowRight, Lightbulb, X } from 'lucide-react';
import { AcademicAlert } from '../types/student.types';

interface AcademicAlertsCardProps {
  alerts: AcademicAlert[];
  isLoading?: boolean;
  onOpenSimulator?: () => void;
}

export const AcademicAlertsCard: React.FC<AcademicAlertsCardProps> = ({
  alerts,
  isLoading = false,
  onOpenSimulator
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const visibleAlerts = alerts.filter(a => !dismissedIds.has(a.id));

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 mb-6 animate-pulse">
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-1/4 mb-4"></div>
        <div className="space-y-3">
          <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
          <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (visibleAlerts.length === 0) {
    return null;
  }

  const getAlertStyle = (type: string) => {
    switch (type) {
      case 'warning':
        return {
          container: 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40 text-amber-900 dark:text-amber-200',
          badge: 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-700/50',
          icon: <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        };
      case 'danger':
        return {
          container: 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40 text-rose-900 dark:text-rose-200',
          badge: 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-700/50',
          icon: <AlertOctagon className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
        };
      case 'success':
        return {
          container: 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200',
          badge: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/50',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
        };
      case 'info':
      default:
        return {
          container: 'bg-blue-50/70 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/40 text-blue-900 dark:text-blue-200',
          badge: 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700/50',
          icon: <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
        };
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 mb-6 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              Khuyến nghị & Cảnh báo học tập thông minh
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                {visibleAlerts.length} ghi chú
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phân tích tự động dựa trên quy chuẩn Thông tư 22/2021/TT-BGDĐT
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenSimulator && (
            <button
              onClick={onOpenSimulator}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              Giả lập điểm (What-If)
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isExpanded ? 'Thu gọn' : 'Mở rộng'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
          {visibleAlerts.map(alert => {
            const style = getAlertStyle(alert.type);
            return (
              <div
                key={alert.id}
                className={`flex flex-col justify-between p-4 rounded-xl border ${style.container} transition-all duration-200 hover:shadow-sm`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {style.icon}
                      <h4 className="text-sm font-semibold leading-tight line-clamp-1">
                        {alert.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {alert.subjectName && (
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${style.badge}`}>
                          {alert.subjectName} {alert.currentScore !== null && alert.currentScore !== undefined ? `(${alert.currentScore})` : ''}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setDismissedIds(prev => new Set([...prev, alert.id]))}
                        className="p-0.5 text-slate-400 hover:text-slate-600 rounded transition-colors"
                        title="Ẩn thông báo này"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {alert.message}
                  </p>
                </div>

                {alert.actionSuggestion && (
                  <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <span className="font-medium text-[11px] leading-tight">
                      <strong className="text-slate-800 dark:text-slate-200">Gợi ý:</strong> {alert.actionSuggestion}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
