import React, { useState, useEffect } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, RefreshCw, Target, Award, ArrowRight } from 'lucide-react';
import { SubjectGrade, SimulateGradesPayload, SimulateGradesResult, SimulateGradeItemInput } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface GradeSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: SubjectGrade[];
  academicYear: string;
  semester: string;
  currentGpa?: string;
  currentRank?: string;
}

export const GradeSimulatorModal: React.FC<GradeSimulatorModalProps> = ({
  isOpen,
  onClose,
  subjects,
  academicYear,
  semester,
  currentGpa,
  currentRank
}) => {
  // Target rank selection: 'xuat_sac' | 'gioi' | 'kha'
  const [targetRank, setTargetRank] = useState<string>('gioi');
  
  // Track simulated scores per subject for Cuối kỳ (CK)
  const [simulatedScores, setSimulatedScores] = useState<Record<string, number>>({});
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<SimulateGradesResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Initial populate from actual subjects
  useEffect(() => {
    if (subjects.length > 0) {
      const initial: Record<string, number> = {};
      subjects.forEach(s => {
        if (!s.isEvaluationOnly) {
          const parsed = parseFloat(s.ddgCk ? s.ddgCk.replace(',', '.') : (s.ddgGk ? s.ddgGk.replace(',', '.') : '8.0'));
          initial[s.subjectCode] = isNaN(parsed) ? 8.0 : parsed;
        }
      });
      setSimulatedScores(initial);
    }
  }, [subjects, isOpen]);

  // Run initial simulation when modal opens or targetRank changes
  useEffect(() => {
    if (isOpen && Object.keys(simulatedScores).length > 0) {
      runSimulation(simulatedScores, targetRank);
    }
  }, [isOpen, targetRank]);

  if (!isOpen) return null;

  const runSimulation = async (scores: Record<string, number>, target: string) => {
    try {
      setIsSimulating(true);
      setErrorMsg('');

      const items: SimulateGradeItemInput[] = Object.entries(scores).map(([code, val]) => ({
        subjectCode: code,
        gradeComponent: 'Cuối kỳ',
        simulatedScore: val
      }));

      const payload: SimulateGradesPayload = {
        academicYear,
        semester,
        targetRank: target,
        simulatedScores: items
      };

      const result = await studentApi.simulateGrades(payload);
      setSimulationResult(result);
    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể thực hiện giả lập điểm. Vui lòng thử lại.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleScoreChange = (code: string, newScore: number) => {
    const clamped = Math.max(0, Math.min(10, Math.round(newScore * 10) / 10));
    const nextScores = { ...simulatedScores, [code]: clamped };
    setSimulatedScores(nextScores);
    runSimulation(nextScores, targetRank);
  };

  const applyPreset = (preset: 'boost_all' | 'boost_weak' | 'reset') => {
    const next: Record<string, number> = {};
    subjects.forEach(s => {
      if (!s.isEvaluationOnly) {
        const actual = parseFloat(s.ddgCk ? s.ddgCk.replace(',', '.') : (s.ddgGk ? s.ddgGk.replace(',', '.') : '8.0'));
        const base = isNaN(actual) ? 8.0 : actual;

        if (preset === 'reset') {
          next[s.subjectCode] = base;
        } else if (preset === 'boost_all') {
          next[s.subjectCode] = Math.min(10, Math.round((base + 0.5) * 10) / 10);
        } else if (preset === 'boost_weak') {
          next[s.subjectCode] = base < 8.5 ? Math.min(10, Math.round((base + 1.0) * 10) / 10) : base;
        }
      }
    });
    setSimulatedScores(next);
    runSimulation(next, targetRank);
  };

  const numericSubjects = subjects.filter(s => !s.isEvaluationOnly);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-50/50 via-white to-purple-50/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-purple-950/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Dự Báo Điểm Số & Xếp Loại (What-If Analysis)
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  TT 22/2021/TT-BGDĐT
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mô phỏng điểm thi cuối kỳ các môn để tính toán trước ĐTB học kỳ và danh hiệu đạt được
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

        {/* Modal Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl dark:bg-rose-950/30 dark:border-rose-900/40 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Top Panel: Target Rank & Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Target rank chooser */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col justify-between">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-2">
                  <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Mục tiêu học lực mong muốn:
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTargetRank('xuat_sac')}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all ${
                      targetRank === 'xuat_sac'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Xuất sắc
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetRank('gioi')}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all ${
                      targetRank === 'gioi'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Giỏi
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetRank('kha')}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all ${
                      targetRank === 'kha'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Khá
                  </button>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-500">
                <span>Học kỳ mô phỏng:</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{semester} ({academicYear})</span>
              </div>
            </div>

            {/* GPA comparison card */}
            <div className="p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-br from-indigo-50/60 to-purple-50/40 dark:from-indigo-950/30 dark:to-purple-950/20 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">ĐTB Hiện tại vs Dự báo</span>
                {simulationResult && (
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    parseFloat(simulationResult.gpaDifference.replace(',', '.')) >= 0
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                  }`}>
                    {parseFloat(simulationResult.gpaDifference.replace(',', '.')) >= 0 ? '+' : ''}{simulationResult.gpaDifference}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2 my-2">
                <span className="text-2xl font-extrabold text-slate-400 dark:text-slate-500 line-through text-opacity-80">
                  {simulationResult?.currentGpa?.toFixed(1) || currentGpa || '8.6'}
                </span>
                <ArrowRight className="w-4 h-4 text-indigo-500" />
                <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                  {simulationResult?.simulatedGpa?.toFixed(1) || '8.6'}
                </span>
                <span className="text-xs text-slate-500 font-medium">/ 10</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tính toán dựa trên công thức nhân hệ số 3 điểm Cuối kỳ
              </p>
            </div>

            {/* Predicted Rank outcome card */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Xếp loại dự kiến</span>
                {simulationResult && (
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                    simulationResult.isTargetAchieved
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300'
                  }`}>
                    {simulationResult.isTargetAchieved ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {simulationResult.isTargetAchieved ? 'Đạt mục tiêu' : 'Cần phấn đấu thêm'}
                  </span>
                )}
              </div>
              <div className="my-2">
                <div className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  {simulationResult?.predictedRank || currentRank || 'Học sinh Giỏi'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Mục tiêu đã chọn: <strong className="text-indigo-600 dark:text-indigo-400">{simulationResult?.targetRank || 'Học sinh Giỏi'}</strong>
                </div>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    simulationResult?.isTargetAchieved ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(10, ((simulationResult?.simulatedGpa || 8.0) / 10) * 100))}%`
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* Quick Preset Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
              Thiết lập nhanh bài thi Cuối kỳ:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset('boost_all')}
                className="px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 dark:text-indigo-300 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 rounded-lg transition-colors"
              >
                +0.5 điểm tất cả môn
              </button>
              <button
                type="button"
                onClick={() => applyPreset('boost_weak')}
                className="px-2.5 py-1 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 dark:text-purple-300 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 rounded-lg transition-colors"
              >
                +1.0 điểm môn dưới 8.5
              </button>
              <button
                type="button"
                onClick={() => applyPreset('reset')}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                Đặt lại điểm gốc
              </button>
            </div>
          </div>

          {/* Interactive Subject Sliders Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                Điều chỉnh điểm thi Cuối kỳ (CK) theo từng môn
                <span className="text-xs font-normal text-slate-500">
                  (Kéo thanh trượt hoặc nhập số)
                </span>
              </h3>
              {isSimulating && (
                <span className="text-xs text-indigo-600 dark:text-indigo-400 animate-pulse font-medium">
                  Đang tính toán lại...
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {numericSubjects.map(sub => {
                const simVal = simulatedScores[sub.subjectCode] ?? 8.0;
                const subRes = simulationResult?.subjectResults?.find(r => r.subjectCode === sub.subjectCode);
                const actualCk = sub.ddgCk || sub.ddgGk || '8.0';

                return (
                  <div
                    key={sub.subjectCode}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-indigo-300 dark:hover:border-indigo-700/60 transition-all shadow-xs"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                          {sub.subjectName}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-500">
                          {sub.subjectCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Hiện tại: {actualCk}</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.1"
                            value={simVal}
                            onChange={e => handleScoreChange(sub.subjectCode, parseFloat(e.target.value) || 0)}
                            className="w-14 px-2 py-0.5 text-xs text-center font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Range slider */}
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-slate-400">0</span>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        step="0.25"
                        value={simVal}
                        onChange={e => handleScoreChange(sub.subjectCode, parseFloat(e.target.value))}
                        className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                      <span className="text-[10px] text-slate-400">10</span>
                    </div>

                    {/* Subject average projection */}
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        ĐTB môn dự kiến:
                      </span>
                      <div className="flex items-center gap-1.5 font-medium">
                        <span className="text-slate-700 dark:text-slate-200 font-bold">
                          {subRes?.simulatedAverage !== null && subRes?.simulatedAverage !== undefined
                            ? subRes.simulatedAverage.toFixed(1)
                            : sub.scoreTbFormatted}
                        </span>
                        {subRes && (
                          <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                            parseFloat(subRes.averageDifference.replace(',', '.')) >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}>
                            ({parseFloat(subRes.averageDifference.replace(',', '.')) >= 0 ? '+' : ''}{subRes.averageDifference})
                          </span>
                        )}
                        <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-300">
                          {subRes?.simulatedEvaluation || sub.evaluation}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI / TT22 Recommendations Box */}
          {simulationResult?.recommendations && simulationResult.recommendations.length > 0 && (
            <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/50 bg-indigo-50/50 dark:bg-indigo-950/20">
              <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                Khuyến nghị chiến lược ôn tập để cán đích mục tiêu:
              </h4>
              <ul className="space-y-1.5 text-xs text-indigo-800 dark:text-indigo-300">
                {simulationResult.recommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0"></span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="text-xs text-slate-500">
            * Dữ liệu mô phỏng nhằm phục vụ định hướng mục tiêu cá nhân và không làm thay đổi bảng điểm chính thức.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
          >
            Đóng bảng giả lập
          </button>
        </div>
      </div>
    </div>
  );
};
