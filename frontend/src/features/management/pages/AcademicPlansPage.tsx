import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Users, 
  School, 
  FileCheck, 
  Check, 
  X, 
  Target, 
  CheckCircle2, 
  Award, 
  GraduationCap
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { 
  SchoolEducationPlan, 
  TeacherAssignmentItem, 
  ClassRoomItem, 
  DepartmentPlanItem 
} from '../types/management.types';
import { useToast } from '../../../context/ToastContext';

type PlanTab = 'education_plan' | 'teacher_assignments' | 'homeroom_classes' | 'dept_plans';

export const AcademicPlansPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<PlanTab>('education_plan');

  // Tab 1 state (MGT-03)
  const [eduPlan, setEduPlan] = useState<SchoolEducationPlan>(schoolDataStore.getEducationPlan());

  // Tab 2 state (MGT-04)
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>(schoolDataStore.getTeachingAssignments());
  const [selectedAssignment, setSelectedAssignment] = useState<TeacherAssignmentItem | null>(null);
  const [editPeriods, setEditPeriods] = useState<number>(17);

  // Tab 3 state (MGT-06)
  const [classes, setClasses] = useState<ClassRoomItem[]>(schoolDataStore.getClassRooms());
  const [selectedClass, setSelectedClass] = useState<ClassRoomItem | null>(null);
  const [newHomeroomId, setNewHomeroomId] = useState('');
  const [newHomeroomName, setNewHomeroomName] = useState('');

  // Tab 4 state (MGT-05)
  const [deptPlans, setDeptPlans] = useState<DepartmentPlanItem[]>(schoolDataStore.getDepartmentPlans());
  const [selectedDeptPlan, setSelectedDeptPlan] = useState<DepartmentPlanItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'approved' | 'revision_requested'>('approved');
  const [reviewFeedback, setReviewFeedback] = useState('');

  const loadData = () => {
    setEduPlan(schoolDataStore.getEducationPlan());
    setAssignments(schoolDataStore.getTeachingAssignments());
    setClasses(schoolDataStore.getClassRooms());
    setDeptPlans(schoolDataStore.getDepartmentPlans());
  };

  useEffect(() => {
    loadData();
    return schoolDataStore.subscribe(loadData);
  }, []);

  // Handlers for MGT-03
  const handlePublishPlan = () => {
    schoolDataStore.updateEducationPlan({
      status: 'published',
      approvedBy: 'TS. Trần Hiệu Trưởng',
      approvedAt: new Date().toISOString()
    });
    showToast('Đã ban hành Kế hoạch Giáo dục Nhà trường năm học 2026 - 2027 chính thức!', 'success');
  };

  // Handlers for MGT-04
  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    schoolDataStore.updateTeachingAssignment(selectedAssignment.id, {
      assignedPeriods: editPeriods
    });
    showToast(`Đã cập nhật phân công cho ${selectedAssignment.teacherName} (${editPeriods} tiết/tuần)`, 'success');
    setSelectedAssignment(null);
  };

  // Handlers for MGT-06
  const handleSaveHomeroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !newHomeroomId) return;
    schoolDataStore.updateClassHomeroom(selectedClass.id, newHomeroomId, newHomeroomName);
    showToast(`Đã phân công ${newHomeroomName} làm GVCN lớp ${selectedClass.code}!`, 'success');
    setSelectedClass(null);
  };

  // Handlers for MGT-05
  const handleReviewDeptPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptPlan) return;
    schoolDataStore.updateDepartmentPlanStatus(selectedDeptPlan.id, reviewAction, reviewFeedback.trim());
    showToast(
      reviewAction === 'approved' 
        ? `Đã phê duyệt kế hoạch của ${selectedDeptPlan.departmentName}!`
        : `Đã gửi yêu cầu chỉnh sửa tới ${selectedDeptPlan.departmentName}!`,
      reviewAction === 'approved' ? 'success' : 'warning'
    );
    setSelectedDeptPlan(null);
    setReviewFeedback('');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Kế hoạch Giáo dục & Phân công Chuyên môn</h2>
            <span className="text-[11px] font-mono font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
              MGT-03 → MGT-06
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản trị Kế hoạch giáo dục nhà trường, định mức phân công giáo viên, phân bổ GVCN và duyệt kế hoạch tổ bộ môn.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'education_plan' && (
            <button
              onClick={handlePublishPlan}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Ban hành Kế hoạch Năm học</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-1.5">
        {[
          { id: 'education_plan', label: '1. Kế hoạch Giáo dục (MGT-03)', icon: BookOpen },
          { id: 'teacher_assignments', label: '2. Phân công Chuyên môn (MGT-04)', icon: Users, badge: `${assignments.length} GV` },
          { id: 'homeroom_classes', label: '3. Danh mục Lớp & GVCN (MGT-06)', icon: School, badge: `${classes.length} Lớp` },
          { id: 'dept_plans', label: '4. Duyệt Kế hoạch Tổ (MGT-05)', icon: FileCheck, badge: `${deptPlans.filter(p => p.status === 'pending').length} Chờ duyệt` }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: KẾ HOẠCH GIÁO DỤC NHÀ TRƯỜNG (MGT-03) */}
      {activeTab === 'education_plan' && (
        <div className="space-y-6">
          {/* Quality Targets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Chỉ tiêu Đỗ Tốt nghiệp THPT', value: `${eduPlan.qualityTargets.graduationRatePercent}%`, sub: '100% học sinh khối 12', icon: GraduationCap, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Chỉ tiêu Trúng tuyển Đại học', value: `${eduPlan.qualityTargets.universityAdmissionPercent}%`, sub: 'Nguyện vọng 1 & 2', icon: Target, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Học sinh Hạnh kiểm Tốt', value: `${eduPlan.qualityTargets.goodConductPercent}%`, sub: 'Rèn luyện đạo đức', icon: Award, color: 'text-purple-600', bg: 'bg-purple-50' },
              { label: 'Học lực Khá & Giỏi', value: `${eduPlan.qualityTargets.excellentStudentsPercent}%`, sub: 'Chất lượng mũi nhọn', icon: CheckCircle2, color: 'text-amber-600', bg: 'bg-amber-50' }
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-semibold">{stat.label}</div>
                    <div className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">{stat.value}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{stat.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Curriculum Distribution Table GDPT 2018 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Khung Phân bổ Số tiết / Tuần theo Chương trình GDPT 2018
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quy định 35 tuần thực học (Học kỳ I: 18 tuần, Học kỳ II: 17 tuần)
                </p>
              </div>

              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold">
                Đã phê duyệt ban hành
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">STT</th>
                    <th className="py-3 px-4">Môn học / Hoạt động giáo dục</th>
                    <th className="py-3 px-4">Tổ bộ môn phụ trách</th>
                    <th className="py-3 px-4 text-center">Khối 10 (tiết/tuần)</th>
                    <th className="py-3 px-4 text-center">Khối 11 (tiết/tuần)</th>
                    <th className="py-3 px-4 text-center">Khối 12 (tiết/tuần)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {eduPlan.subjectCurriculums.map((sub, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{sub.subjectName}</td>
                      <td className="py-3 px-4 text-slate-600">{sub.departmentName}</td>
                      <td className="py-3 px-4 text-center font-bold text-blue-700 bg-blue-50/30">{sub.grade10Periods}</td>
                      <td className="py-3 px-4 text-center font-bold text-purple-700 bg-purple-50/30">{sub.grade11Periods}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-700 bg-emerald-50/30">{sub.grade12Periods}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PHÂN CÔNG CHUYÊN MÔN GIÁO VIÊN (MGT-04) */}
      {activeTab === 'teacher_assignments' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Bảng Giám sát Định mức Giảng dạy Giáo viên</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Định mức chuẩn: 17 tiết/tuần • GVCN: 13 tiết/tuần (-4) • Tổ trưởng: 14 tiết/tuần (-3)
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">
                Thống kê: <strong className="text-emerald-600">{assignments.filter(a => a.status === 'balanced').length}</strong> đạt chuẩn, <strong className="text-rose-600">{assignments.filter(a => a.status === 'under_quota').length}</strong> thiếu tiết, <strong className="text-amber-600">{assignments.filter(a => a.status === 'over_quota').length}</strong> vượt định mức.
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Giáo viên</th>
                    <th className="py-3 px-4">Tổ bộ môn</th>
                    <th className="py-3 px-4">Nhiệm vụ kiêm nhiệm</th>
                    <th className="py-3 px-4">Lớp giảng dạy</th>
                    <th className="py-3 px-4 text-center">Tiết dạy</th>
                    <th className="py-3 px-4 text-center">Giảm trừ</th>
                    <th className="py-3 px-4 text-center">Tổng tiết</th>
                    <th className="py-3 px-4 text-center">Định mức</th>
                    <th className="py-3 px-4 text-center">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {assignments.map((asg) => (
                    <tr key={asg.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{asg.teacherName}</td>
                      <td className="py-3 px-4 text-slate-600">{asg.departmentName}</td>
                      <td className="py-3 px-4">
                        {asg.isHomeroom && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 mr-1">
                            GVCN {asg.homeroomClass}
                          </span>
                        )}
                        {asg.isHeadOfDept && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            Tổ trưởng
                          </span>
                        )}
                        {!asg.isHomeroom && !asg.isHeadOfDept && (
                          <span className="text-slate-400">Giảng dạy chính</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          {asg.assignedClasses.map((cls, idx) => (
                            <span key={idx} className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              {cls}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900">{asg.assignedPeriods}</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-500">-{asg.reductionPeriods}</td>
                      <td className="py-3 px-4 text-center font-bold text-blue-700 font-mono">{asg.totalPeriods}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-600">{asg.standardQuota}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          asg.status === 'balanced'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : asg.status === 'over_quota'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {asg.status === 'balanced' ? 'Chuẩn định mức' : asg.status === 'over_quota' ? `Thừa +${asg.balance} tiết` : `Thiếu ${asg.balance} tiết`}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAssignment(asg);
                            setEditPeriods(asg.assignedPeriods);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          Điều chỉnh
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DANH MỤC LỚP HỌC & PHÂN CÔNG GVCN (MGT-06) */}
      {activeTab === 'homeroom_classes' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Danh mục 24 Lớp học & Giáo viên Chủ nhiệm</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Quản lý phân bổ phòng học cố định, sĩ số và giáo viên chủ nhiệm toàn trường năm học 2026 - 2027.
              </p>
            </div>

            <div className="text-xs text-slate-500">
              Tổng số: <strong>{classes.length}</strong> lớp học đang hoạt động
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <div key={cls.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-slate-900">{cls.code}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      Khối {cls.gradeLevel}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-500 font-mono">
                    {cls.studentCount} HS
                  </span>
                </div>

                <div className="text-xs space-y-1.5 text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Giáo viên chủ nhiệm:</span>
                    <strong className="text-slate-900">{cls.homeroomTeacherName}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Phòng học cố định:</span>
                    <span className="font-mono text-slate-700">{cls.roomLocation}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Lớp trưởng:</span>
                    <span className="text-slate-700">{cls.classMonitorName}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClass(cls);
                      setNewHomeroomId(cls.homeroomTeacherId);
                      setNewHomeroomName(cls.homeroomTeacherName);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-700 font-bold px-3 py-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    Đổi GVCN →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: DUYỆT KẾ HOẠCH TỔ CHUYÊN MÔN (MGT-05) */}
      {activeTab === 'dept_plans' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Thẩm định Kế hoạch Chuyên môn & Giáo án các Tổ</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ban Giám Hiệu phê duyệt định hướng đổi mới phương pháp, kiểm tra đánh giá và giáo án mẫu.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {deptPlans.map((dp) => (
              <div key={dp.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      {dp.departmentName}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      dp.status === 'approved' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : dp.status === 'revision_requested'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {dp.status === 'approved' ? 'BGH Đã phê duyệt' : dp.status === 'revision_requested' ? 'Yêu cầu điều chỉnh' : 'Chờ BGH duyệt'}
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400 font-mono">
                    Nộp: {new Date(dp.submittedAt).toLocaleDateString('vi-VN')} • Người nộp: {dp.headName}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900 mb-1">{dp.title}</h4>
                  <div className="text-xs text-slate-500">
                    Kèm theo <strong>{dp.attachedPlansCount}</strong> bộ hồ sơ / ma trận đặc tả đề kiểm tra định kỳ.
                  </div>
                </div>

                {dp.feedback && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                    <strong>Ý kiến thẩm định của BGH:</strong> "{dp.feedback}"
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDeptPlan(dp);
                      setReviewAction('approved');
                      setReviewFeedback(dp.feedback || '');
                    }}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    Thẩm định & Phê duyệt
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Điều chỉnh Phân công Tiết dạy (MGT-04) */}
      {selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Điều chỉnh Định mức Tiết dạy (MGT-04)</h3>
              <button onClick={() => setSelectedAssignment(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div>Giáo viên: <strong className="text-slate-900">{selectedAssignment.teacherName}</strong></div>
                <div>Tổ bộ môn: <strong>{selectedAssignment.departmentName}</strong></div>
                <div>Định mức quy định: <strong>{selectedAssignment.standardQuota} tiết/tuần</strong></div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số tiết phân công thực dạy / tuần *</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  required
                  value={editPeriods}
                  onChange={(e) => setEditPeriods(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-base font-bold text-blue-700 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setSelectedAssignment(null)} className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs">
                  Lưu phân công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Phân công Giáo viên Chủ nhiệm (MGT-06) */}
      {selectedClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Phân công GVCN Lớp {selectedClass.code} (MGT-06)</h3>
              <button onClick={() => setSelectedClass(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHomeroom} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chọn Giáo viên Chủ nhiệm mới *</label>
                <select
                  value={newHomeroomId}
                  onChange={(e) => {
                    setNewHomeroomId(e.target.value);
                    const opt = e.target.selectedOptions[0];
                    if (opt) setNewHomeroomName(opt.text);
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none"
                >
                  <option value="u8">Cô Hoàng Thu Hà (Ngữ văn)</option>
                  <option value="u7">Thầy Vũ Tuấn Anh (Toán học)</option>
                  <option value="u6">Cô Nguyễn Thị Mai (Toán học)</option>
                  <option value="u5">Thầy Phạm Tổ Trưởng (Toán - Tin)</option>
                  <option value="u4">Thầy Lê Văn Giáo Vụ (Vật lý)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setSelectedClass(null)} className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs">
                  Xác nhận phân công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Thẩm định Kế hoạch Tổ Chuyên môn (MGT-05) */}
      {selectedDeptPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Thẩm định Kế hoạch: {selectedDeptPlan.departmentName}</h3>
              <button onClick={() => setSelectedDeptPlan(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReviewDeptPlan} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Kết luận thẩm định của Ban Giám Hiệu *</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer ${
                    reviewAction === 'approved' ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold' : 'border-slate-200 text-slate-700'
                  }`}>
                    <input type="radio" name="revAction" checked={reviewAction === 'approved'} onChange={() => setReviewAction('approved')} />
                    <span>Phê duyệt Kế hoạch</span>
                  </label>

                  <label className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer ${
                    reviewAction === 'revision_requested' ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold' : 'border-slate-200 text-slate-700'
                  }`}>
                    <input type="radio" name="revAction" checked={reviewAction === 'revision_requested'} onChange={() => setReviewAction('revision_requested')} />
                    <span>Yêu cầu Chỉnh sửa</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ý kiến chỉ đạo / Góp ý chi tiết</label>
                <textarea
                  rows={3}
                  placeholder="Ghi rõ yêu cầu chỉnh sửa hoặc hướng dẫn triển khai..."
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => setSelectedDeptPlan(null)} className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs">
                  Gửi kết luận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
