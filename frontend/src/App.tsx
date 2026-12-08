import React from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Forbidden403Page } from './components/Forbidden403Page';
import { DashboardLayout } from './components/DashboardLayout';
import { ClassesPage } from './features/academic/pages/ClassesPage';
import { SubjectsPage } from './features/academic/pages/SubjectsPage';
import { TimetablesPage } from './features/academic/pages/TimetablesPage';
import { PublishedSchedulePage } from './features/academic/pages/PublishedSchedulePage';
import { ScheduleExceptionsPage } from './features/academic/pages/ScheduleExceptionsPage';
import { AcademicEventsPage } from './features/academic/pages/AcademicEventsPage';
import { AcademicDashboardSummary } from './features/academic/pages/AcademicDashboardSummary';
import { StudentsPage } from './features/academic/pages/StudentsPage';
import { TeachersPage } from './features/academic/pages/TeachersPage';
import { AcademicAccount } from './features/academic/pages/AcademicDataTools';
import { AcademicReportsPage } from './features/academic/pages/AcademicReportsPage';
import { AcademicWorkspace } from './features/academic/AcademicWorkspace';
import { AdminRoutes } from './features/admin/routes/adminRoutes';
import { ManagementRoutes } from './features/management/routes/managementRoutes';
import {
  Users,
  Calendar,
  GraduationCap,
  Award,
  Clock,
  ArrowLeftRight,
} from 'lucide-react';

const AccountantRoutes = React.lazy(() =>
  import('./features/accountant/routes/accountantRoutes').then((m) => ({ default: m.AccountantRoutes })),
);
const AccountantFeesDashboard = React.lazy(() =>
  import('./features/accountant/pages/AccountantFeesDashboard').then((m) => ({ default: m.AccountantFeesDashboard })),
);
const FacilityRoutes = React.lazy(() =>
  import('./features/facility/routes/facilityRoutes').then((m) => ({ default: m.FacilityRoutes })),
);
const ParentRoutes = React.lazy(() =>
  import('./features/parent/routes/parentRoutes').then((m) => ({ default: m.ParentRoutes })),
);
const StudentRoutes = React.lazy(() =>
  import('./features/student/routes/studentRoutes').then((m) => ({ default: m.StudentRoutes })),
);

const PortalFallback: React.FC = () => (
  <div className="py-12 text-center text-sm text-slate-600">Đang tải phân hệ...</div>
);

const AccountantPortalSwitch: React.FC = () => {
  const [portalMode, setPortalMode] = React.useState<'tv4' | 'student_fees'>('tv4');

  return (
    <div className="tv4-shell space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <ArrowLeftRight className="w-4 h-4 text-[#0B4F8A] shrink-0" aria-hidden="true" />
          <span>Không gian Kế toán</span>
        </div>
        <div role="group" aria-label="Chọn giao diện làm việc Kế toán" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={portalMode === 'tv4'}
            onClick={() => setPortalMode('tv4')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4F8A] ${
              portalMode === 'tv4'
                ? 'bg-[#0B4F8A] text-white border-[#0B4F8A]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Quản lý Tài chính (TV4)
          </button>
          <button
            type="button"
            aria-pressed={portalMode === 'student_fees'}
            onClick={() => setPortalMode('student_fees')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4F8A] ${
              portalMode === 'student_fees'
                ? 'bg-[#0B4F8A] text-white border-[#0B4F8A]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Thu học phí Cổng HS/PH
          </button>
        </div>
      </div>

      <React.Suspense fallback={<PortalFallback />}>
        {portalMode === 'tv4' ? <AccountantRoutes /> : <AccountantFeesDashboard />}
      </React.Suspense>
    </div>
  );
};

export const App: React.FC = () => {
  const { user, isAuthenticated, isLoading, currentDashboard, setCurrentDashboard, hasPermission } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          <div className="text-white text-sm font-semibold tracking-wide">Đang tải hệ thống SOMS...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <LoginPage />;
  }

  const userRoles = user.roles.map(r => r.toLowerCase());
  const isStudent = userRoles.includes('student');
  const isParent = userRoles.includes('parent');

  // If user is currently on the Parent Dashboard or is a parent
  const shouldRenderParentPortal =
    currentDashboard === '/parent/dashboard' ||
    currentDashboard.startsWith('/parent/') ||
    (isParent && !currentDashboard.startsWith('/admin') && !currentDashboard.startsWith('/management') && !currentDashboard.startsWith('/academic') && !currentDashboard.startsWith('/teacher') && !currentDashboard.startsWith('/accountant') && !currentDashboard.startsWith('/facilities') && !currentDashboard.startsWith('/department') && !currentDashboard.startsWith('/student'));

  if (shouldRenderParentPortal) {
    return (
      <React.Suspense fallback={<PortalFallback />}>
        <ParentRoutes />
      </React.Suspense>
    );
  }

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';

  // Route Guard: Cổng Quản trị hệ thống (/admin/*)
  if (pathname.startsWith('/admin') || currentDashboard.startsWith('/admin')) {
    if (!userRoles.includes('system_admin')) {
      return (
        <Forbidden403Page
          targetPortal="Cổng Quản trị hệ thống (System Admin)"
          requiredRoleName="Quản trị hệ thống (system_admin)"
        />
      );
    }
    return <AdminRoutes />;
  }

  // Route Guard: Cổng Ban Giám Hiệu (/management/*)
  if (pathname.startsWith('/management') || currentDashboard.startsWith('/management')) {
    if (!userRoles.includes('school_management')) {
      return (
        <Forbidden403Page
          targetPortal="Cổng điều hành Ban Giám Hiệu (School Management)"
          requiredRoleName="Ban Giám Hiệu (school_management)"
        />
      );
    }
    return <ManagementRoutes />;
  }

  // If user is currently on the Student Dashboard or is a student
  // Note: Only route to StudentRoutes if user explicitly navigated to student dashboard OR is a student
  const shouldRenderStudentPortal = 
    pathname.startsWith('/student') ||
    currentDashboard === '/student/dashboard' || 
    (isStudent && !currentDashboard.startsWith('/academic') && !currentDashboard.startsWith('/teacher') && !currentDashboard.startsWith('/accountant') && !currentDashboard.startsWith('/facilities') && !currentDashboard.startsWith('/department') && !currentDashboard.startsWith('/parent'));

  if (shouldRenderStudentPortal) {
    return (
      <React.Suspense fallback={<PortalFallback />}>
        <StudentRoutes />
      </React.Suspense>
    );
  }

  // Render the appropriate dashboard based on currentDashboard route
  switch (currentDashboard) {
    case '/academic/schedule-exceptions':
      return hasPermission('scheduling.manage')
        ? <AcademicWorkspace title="Ngoại lệ lịch"><ScheduleExceptionsPage /></AcademicWorkspace>
        : <Forbidden403Page targetPortal="Ngoại lệ lịch" requiredRoleName="Giáo vụ có quyền quản lý lịch" />;

    case '/academic/events':
    case '/academic/adjustments':
    case '/academic/exams': {
      const exams = hasPermission('exams.manage') && (currentDashboard === '/academic/exams' || !hasPermission('scheduling.manage'));
      return <AcademicWorkspace title={exams ? 'Lịch kiểm tra' : 'Dạy thay và đổi tiết'}>
        <AcademicEventsPage key={exams ? 'exams' : 'adjustments'} mode={exams ? 'exams' : 'adjustments'} />
      </AcademicWorkspace>;
    }

    case '/academic/timetables':
      return <AcademicWorkspace title="Thời khóa biểu" description="Xếp tiết, kiểm tra xung đột và theo dõi phiên bản từng học kỳ.">
        <TimetablesPage />
      </AcademicWorkspace>;

    case '/academic/subjects':
      return <AcademicWorkspace title="Môn học" description="Quản lý danh mục môn học của trường.">
        <SubjectsPage />
      </AcademicWorkspace>;

    case '/academic/students':
      return <AcademicWorkspace title="Học sinh" description="Tìm, cập nhật và nhập hồ sơ học sinh.">
        <StudentsPage />
      </AcademicWorkspace>;

    case '/academic/teachers':
      return <AcademicWorkspace title="Giáo viên" description="Tra cứu giáo viên đang công tác theo mã hoặc họ tên.">
        <TeachersPage />
      </AcademicWorkspace>;

    case '/academic/classes':
      return <AcademicWorkspace title="Lớp học" description="Quản lý lớp, ghi danh và phân công theo năm học.">
        <ClassesPage />
      </AcademicWorkspace>;

    case '/academic/reports':
      return <AcademicWorkspace title="Báo cáo Giáo vụ" description="Theo dõi điểm danh, nhập điểm và lịch giảng dạy.">
        <AcademicReportsPage />
      </AcademicWorkspace>;

    case '/academic/account':
      return <AcademicWorkspace title="Tài khoản">
        <AcademicAccount />
      </AcademicWorkspace>;

    case '/academic/dashboard':
      return <AcademicWorkspace title="Tổng quan Giáo vụ" description="Theo dõi sĩ số, phân công và lịch học theo trường, năm học và học kỳ.">
        {hasPermission('academic.manage') && <AcademicDashboardSummary />}
      </AcademicWorkspace>;

    case '/department/dashboard':
      return (
        <DashboardLayout
          roleCode="head_of_department"
          roleName="Tổ trưởng chuyên môn"
          title="Quản lý Tổ chuyên môn"
          description="Quản trị giáo viên trong tổ bộ môn, kế hoạch bài dạy, phân công giảng dạy và duyệt dạy thay."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Users className="w-6 h-6 text-amber-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Giáo viên trong tổ</h3>
              <p className="text-sm text-slate-500">Theo dõi định mức tiết dạy, lịch giảng dạy và tiến độ nhập điểm bộ môn.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Clock className="w-6 h-6 text-blue-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Đề xuất Dạy thay</h3>
              <p className="text-sm text-slate-500">Xử lý yêu cầu nghỉ phép và điều phối giáo viên dạy thay trong tổ bộ môn.</p>
            </div>
          </div>
        </DashboardLayout>
      );

    case '/teacher/schedule':
      return <DashboardLayout roleCode="teacher" roleName="Giáo viên"
        title="Lịch đã công bố" description="Tra cứu lịch theo ngày.">
        <button className="mb-4 font-semibold underline" onClick={() => setCurrentDashboard('/teacher/dashboard')}>Về tổng quan</button>
        <PublishedSchedulePage />
      </DashboardLayout>;

    case '/teacher/dashboard':
      return (
        <DashboardLayout
          roleCode="teacher"
          roleName="Giáo viên"
          title="Không gian Giáo viên Giảng dạy"
          description="Lịch dạy cá nhân, ghi nhận chuyên cần, nhập điểm bài kiểm tra và công tác chủ nhiệm lớp."
        >
          {hasPermission('teaching_schedule.view') && <button className="mb-4 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
            onClick={() => setCurrentDashboard('/teacher/schedule')}>Lịch đã công bố</button>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Calendar className="w-6 h-6 text-teal-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Lịch dạy hôm nay</h3>
              <p className="text-sm text-slate-500">Xem các tiết giảng dạy được phân công trong tuần theo thời khóa biểu.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Award className="w-6 h-6 text-blue-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Sổ Điểm Điện tử</h3>
              <p className="text-sm text-slate-500">Nhập điểm thường xuyên, định kỳ cho các lớp phụ trách đúng thẩm quyền.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Users className="w-6 h-6 text-purple-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Lớp Chủ nhiệm</h3>
              <p className="text-sm text-slate-500">Quản lý chuyên cần, hạnh kiểm, liên lạc phụ huynh cho lớp đang phụ trách.</p>
            </div>
          </div>
        </DashboardLayout>
      );

    case '/accountant/dashboard':
      return (
        <DashboardLayout
          roleCode="accountant"
          roleName="Kế toán"
          title="Bảng quản lý Thu chi & Học phí"
          description="Quản lý danh mục học phí, chiến dịch thu, thanh toán, đối soát và đồng bộ học phí Cổng Học sinh/Phụ huynh."
        >
          <AccountantPortalSwitch />
        </DashboardLayout>
      );

    case '/facilities/dashboard':
      return (
        <DashboardLayout
          roleCode="facility_staff"
          roleName="Nhân viên CSVC"
          title="Quản lý Cơ sở vật chất & Thiết bị"
          description="Quản lý phòng học, mượn trả thiết bị, tiếp nhận sự cố và lập lịch bảo trì định kỳ."
        >
          <React.Suspense fallback={<PortalFallback />}>
            <FacilityRoutes />
          </React.Suspense>
        </DashboardLayout>
      );

    case '/student/dashboard':
      return (
        <DashboardLayout
          roleCode="student"
          roleName="Học sinh"
          title="Không gian Học tập Học sinh"
          description="Tra cứu thời khóa biểu cá nhân, lịch thi, kết quả điểm số và thông báo nhà trường."
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Calendar className="w-6 h-6 text-cyan-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Thời khóa biểu của tôi</h3>
              <p className="text-sm text-slate-500">Xem lịch học từng ngày, phòng học và giáo viên giảng dạy môn học.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <Award className="w-6 h-6 text-blue-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Bảng điểm Cá nhân</h3>
              <p className="text-sm text-slate-500">Tra cứu kết quả học tập, điểm các bài kiểm tra được giáo viên công bố.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <GraduationCap className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-bold text-lg text-slate-900 mb-1">Chuyên cần &amp; Lịch thi</h3>
              <p className="text-sm text-slate-500">Xem số buổi học, số tiết vắng và lịch thi các môn học trong kỳ.</p>
            </div>
          </div>
        </DashboardLayout>
      );

    default:
      return <LoginPage />;
  }
};
