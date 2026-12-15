import React from 'react';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Forbidden403Page } from './components/Forbidden403Page';
import { DepartmentPortal, TeacherPortal } from './features/teaching/TeachingPortals';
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
  Calendar,
  GraduationCap,
  Award,
} from 'lucide-react';

const AccountantRoutes = React.lazy(() =>
  import('./features/accountant/routes/accountantRoutes').then((m) => ({ default: m.AccountantRoutes })),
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

  // Route Guard: Cổng Kế toán - Tài chính (/accountant/*)
  if (pathname.startsWith('/accountant') || currentDashboard.startsWith('/accountant')) {
    const canAccessAccountant =
      userRoles.includes('accountant') ||
      userRoles.includes('system_admin') ||
      [
        'finance.manage',
        'fee_categories.manage',
        'fee_campaigns.manage',
        'debts.track',
        'payments.record',
        'payments.reconcile',
      ].some((perm) => hasPermission(perm));

    if (!canAccessAccountant) {
      return (
        <Forbidden403Page
          targetPortal="Cổng Kế toán - Tài chính"
          requiredRoleName="Kế toán (accountant)"
        />
      );
    }

    return (
      <React.Suspense fallback={<PortalFallback />}>
        <AccountantRoutes />
      </React.Suspense>
    );
  }

  // Route Guard: Cổng Cơ sở vật chất & Thiết bị (/facilities/*)
  if (pathname.startsWith('/facilities') || currentDashboard.startsWith('/facilities')) {
    const canAccessFacilities =
      userRoles.includes('facility_staff') ||
      userRoles.includes('system_admin') ||
      ['rooms.manage', 'assets.manage', 'repairs.manage', 'facilities.approve_purchase'].some((perm) =>
        hasPermission(perm),
      );

    if (!canAccessFacilities) {
      return (
        <Forbidden403Page
          targetPortal="Cổng Cơ sở vật chất & Thiết bị"
          requiredRoleName="Nhân viên CSVC (facility_staff)"
        />
      );
    }

    return (
      <React.Suspense fallback={<PortalFallback />}>
        <FacilityRoutes />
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
      if (!userRoles.includes('head_of_department')) return <LoginPage />;
      return (
        <DashboardLayout
          roleCode="head_of_department"
          roleName="Tổ trưởng chuyên môn"
          title="Quản lý Tổ chuyên môn"
          description="Quản trị giáo viên trong tổ bộ môn, kế hoạch bài dạy, phân công giảng dạy và duyệt dạy thay."
        >
          <DepartmentPortal />
        </DashboardLayout>
      );

    case '/teacher/schedule':
      if (!userRoles.includes('teacher') || !hasPermission('teaching_schedule.view'))
        return <Forbidden403Page targetPortal="Lịch đã công bố" requiredRoleName="Giáo viên có quyền xem lịch" />;
      return <DashboardLayout roleCode="teacher" roleName="Giáo viên"
        title="Lịch đã công bố" description="Tra cứu lịch theo ngày.">
        <button className="mb-4 font-semibold underline" onClick={() => setCurrentDashboard('/teacher/dashboard')}>Về tổng quan</button>
        <PublishedSchedulePage />
      </DashboardLayout>;

    case '/teacher/dashboard':
      if (!userRoles.includes('teacher')) return <LoginPage />;
      return (
        <DashboardLayout
          roleCode="teacher"
          roleName="Giáo viên"
          title="Không gian Giáo viên Giảng dạy"
          description="Lịch dạy cá nhân, ghi nhận chuyên cần, nhập điểm bài kiểm tra và công tác chủ nhiệm lớp."
        >
          {hasPermission('teaching_schedule.view') && <button className="mb-4 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
            onClick={() => setCurrentDashboard('/teacher/schedule')}>Lịch đã công bố</button>}
          <TeacherPortal />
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
