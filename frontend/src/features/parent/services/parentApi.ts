import {
  ParentProfile,
  LinkedChild,
  ChildProfileDetail,
  ChildTimetableItem,
  ChildGradesSummary,
  ChildAttendanceSummary,
  ChildExamItem,
  ChildFeeSummary,
  ParentCreatePaymentResponse,
  ParentPaymentStatusResponse,
  ParentFeeExemptionRequest,
  CreateParentFeeExemptionInput,
  FamilyFeeOverview,
  ParentPaymentTransaction,
  ParentFeeNotification,
  ParentUnifiedProcedure,
  CreateParentProcedureInput,
  ParentAnnouncement,
  AnnouncementAttachment,
  CreateParentAnnouncementInput,
  AnnouncementReadStats,
  ParentNotificationPreferences,
  ParentLeaveRequest,
  CreateLeaveRequestInput,
  ParentTeacherMessage,
  TeacherConversationItem,
  TeacherAppointment,
  CreateTeacherAppointmentInput,
  ParentSupportRequest,
  CreateSupportRequestInput,
  CreateSupportReplyInput,
  SupportFaq,
  ParentDashboardSummary
} from '../types/parent.types';

const TOKEN_KEY = 'soms_access_token';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// Fallback demo data to guarantee frontend resilience and pixel-perfect design match
const MOCK_CHILDREN: LinkedChild[] = [
  {
    studentId: '11111111-1111-1111-1111-111111111111',
    studentCode: 'HS110045',
    fullName: 'Nguyễn Minh Anh',
    className: 'Lớp 11A1',
    gradeLevel: 'Khối 11',
    academicYear: '2025 – 2026',
    homeroomTeacher: 'Cô Lê Thu Hà',
    schoolName: 'Trường THPT Chuyên “Học Lại”',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face',
    relationship: 'Mẹ',
    isPrimaryGuardian: true,
    dateOfBirth: '18/05/2008',
    gender: 'Nữ',
    status: 'Đang học'
  },
  {
    studentId: '22222222-2222-2222-2222-222222222222',
    studentCode: 'HS250089',
    fullName: 'Nguyễn Hải Đăng',
    className: 'Lớp 8A2',
    gradeLevel: 'Khối 8',
    academicYear: '2025 – 2026',
    homeroomTeacher: 'Thầy Hoàng Văn Phúc',
    schoolName: 'Trường THCS Nguyễn Trãi',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=face',
    relationship: 'Mẹ',
    isPrimaryGuardian: true,
    dateOfBirth: '12/09/2011',
    gender: 'Nam',
    status: 'Đang học'
  }
];

export const parentApi = {
  async getDashboardSummary(studentId?: string): Promise<ParentDashboardSummary> {
    try {
      const url = studentId ? `/api/parent/dashboard?studentId=${studentId}` : '/api/parent/dashboard';
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Resilient fallback matching design screenshot
    }

    const selectedChild = MOCK_CHILDREN.find(c => c.studentId === studentId) || MOCK_CHILDREN[0];
    const isPrimary = selectedChild.studentId !== '22222222-2222-2222-2222-222222222222';

    return {
      parent: {
        userId: '99999999-9999-9999-9999-999999999999',
        fullName: 'Trần Thị Lan',
        parentTitle: 'cô Trần Thị Lan',
        email: 'phuhuynh@soms.edu.vn',
        phone: '0912 345 678',
        address: 'Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội',
        schoolName: 'Trường THPT Chuyên “Học Lại”',
        avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face',
        linkedChildrenCount: 2
      },
      selectedChild,
      children: MOCK_CHILDREN,
      academicPerformance: isPrimary ? 'Khá' : 'Giỏi',
      attendanceRate: isPrimary ? '97,8%' : '99,2%',
      outstandingFeeFormatted: isPrimary ? '350.000đ' : '0đ',
      outstandingFeeAmount: isPrimary ? 350000 : 0,
      upcomingExamsText: isPrimary ? '2 bài sắp tới' : '1 bài sắp tới',
      todayDateText: 'Thứ Hai, 09/11/2026',
      todayTimetable: isPrimary
        ? [
            { periodNo: 1, periodLabel: 'Tiết 1', timeRange: '07:00 – 07:45', subjectName: 'Ngữ văn', roomName: 'Phòng A203' },
            { periodNo: 2, periodLabel: 'Tiết 2', timeRange: '07:50 – 08:35', subjectName: 'Toán', roomName: 'Phòng A203' },
            { periodNo: 3, periodLabel: 'Tiết 3', timeRange: '08:50 – 09:35', subjectName: 'Tiếng Anh', roomName: 'Phòng A203' },
            { periodNo: 4, periodLabel: 'Tiết 4', timeRange: '09:40 – 10:25', subjectName: 'Vật lí', roomName: 'Phòng A203' }
          ]
        : [
            { periodNo: 1, periodLabel: 'Tiết 1', timeRange: '07:15 – 08:00', subjectName: 'Toán học', roomName: 'Phòng B102' },
            { periodNo: 2, periodLabel: 'Tiết 2', timeRange: '08:05 – 08:50', subjectName: 'Lịch sử & Địa lí', roomName: 'Phòng B102' },
            { periodNo: 3, periodLabel: 'Tiết 3', timeRange: '09:10 – 09:55', subjectName: 'Khoa học Tự nhiên', roomName: 'Phòng B102' },
            { periodNo: 4, periodLabel: 'Tiết 4', timeRange: '10:00 – 10:45', subjectName: 'Tin học', roomName: 'Phòng Lab 2' }
          ],
      recentAnnouncements: [
        {
          id: '30000000-0000-0000-0000-000000000001',
          title: 'Thông báo họp phụ huynh học kỳ I',
          sender: 'Ban Giám hiệu Nhà trường',
          publishedAt: 'Thời gian: 15/11/2026 (Chủ Nhật)',
          summary: 'Thời gian: 15/11/2026 (Chủ Nhật)',
          content: 'Nhà trường kính mời quý phụ huynh tham gia phiên họp phụ huynh học kỳ I...',
          isImportant: true,
          isRead: false,
          isNew: true,
          iconType: 'megaphone',
          category: 'chung'
        },
        {
          id: '30000000-0000-0000-0000-000000000002',
          title: 'Kế hoạch kiểm tra giữa kỳ – Khối 11',
          sender: 'Phòng Giáo vụ',
          publishedAt: '08/11/2026',
          summary: 'Cập nhật lịch kiểm tra các môn.',
          content: 'Lịch kiểm tra chung giữa kỳ I khối 11 sẽ diễn ra từ ngày 18/11/2026...',
          isImportant: false,
          isRead: false,
          isNew: true,
          iconType: 'document',
          category: 'academic'
        },
        {
          id: '30000000-0000-0000-0000-000000000003',
          title: 'Hướng dẫn đăng ký câu lạc bộ học thuật',
          sender: 'Đoàn Trường',
          publishedAt: '05/11/2026',
          summary: 'Đăng ký trước ngày 12/11/2026.',
          content: 'Các câu lạc bộ học thuật Toán học, Robotics, Tiếng Anh mở đơn đăng ký...',
          isImportant: false,
          isRead: true,
          isNew: false,
          iconType: 'book',
          category: 'activity'
        }
      ],
      importantEvents: [
        { id: 'ev-1', dateFormatted: '15/11/2026', title: 'Họp phụ huynh học kỳ I', isPrimary: true },
        { id: 'ev-2', dateFormatted: '18/11/2026', title: 'Kiểm tra giữa kỳ – Môn Toán', isPrimary: false },
        { id: 'ev-3', dateFormatted: '20/11/2026', title: 'Hoạt động chào mừng Ngày Nhà giáo VN', isPrimary: false }
      ],
      schoolContact: {
        schoolName: 'Trường THPT Chuyên “Học Lại”',
        phoneNumber: '0255 3 123 456',
        workingHours: 'Thứ 2 – Thứ 6 (7:00 – 17:00)',
        email: 'vanphong@nguyentrai.edu.vn',
        address: 'Số 50, Phố Nam Cao, Giảng Võ, Ba Đình, Hà Nội'
      }
    };
  },

  async getProfile(): Promise<ParentProfile> {
    try {
      const res = await fetch('/api/parent/me', { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return {
      userId: '99999999-9999-9999-9999-999999999999',
      fullName: 'Trần Thị Lan',
      parentTitle: 'cô Trần Thị Lan',
      email: 'phuhuynh@soms.edu.vn',
      phone: '0912 345 678',
      address: 'Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội',
      schoolName: 'Trường THPT Chuyên “Học Lại”',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face',
      linkedChildrenCount: 2
    };
  },

  async getChildren(): Promise<LinkedChild[]> {
    try {
      const res = await fetch('/api/parent/children', { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return MOCK_CHILDREN;
  },

  async getChildDetail(studentId: string): Promise<ChildProfileDetail> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}`, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = studentId !== '22222222-2222-2222-2222-222222222222';
    return {
      ...(isPrimary ? MOCK_CHILDREN[0] : MOCK_CHILDREN[1]),
      birthPlace: isPrimary ? 'Quảng Nam' : 'Hà Nội',
      nationalId: isPrimary ? '001308012345' : '001311054321',
      permanentAddress: isPrimary ? 'Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng' : 'Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội',
      contactAddress: isPrimary ? 'Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng' : 'Số 15, Phố Hoàng Cầu, Ô Chợ Dừa, Đống Đa, Hà Nội',
      studentEmail: isPrimary ? 'minhanh.hs110045@nguyentrai.edu.vn' : 'haidang.hs25@nguyentrai.edu.vn',
      ethnicity: 'Kinh',
      religion: 'Không',
      healthInsuranceNo: isPrimary ? 'HS4012345678901' : 'HS4019876543210',
      bloodType: isPrimary ? 'A+' : 'O+',
      admissionDate: isPrimary ? '05/09/2023' : '05/09/2024',
      classRoom: isPrimary ? 'Phòng A203 - Tầng 2 Dãy A' : 'Phòng B102 - Tầng 1 Dãy B',
      profileStatus: 'Đã xác thực',
      healthNote: 'Chưa có thông tin đặc biệt về sức khỏe.',
      age: isPrimary ? 17 : 14,
      guardians: [
        {
          relationship: 'Mẹ',
          fullName: 'Trần Thị Lan',
          phone: '0912 345 678',
          email: 'phuhuynh@soms.edu.vn',
          occupation: 'Kế toán trưởng',
          isPrimaryContact: true
        },
        {
          relationship: 'Bố',
          fullName: 'Nguyễn Văn Hùng',
          phone: '0988 765 432',
          email: 'hungnguyen@gmail.com',
          occupation: 'Kỹ sư công nghệ',
          isPrimaryContact: false
        }
      ],
      academicHistory: isPrimary
        ? [
            {
              academicYear: '2025 – 2026',
              className: 'Lớp 11A1',
              schoolName: 'Trường THPT Chuyên “Học Lại”',
              status: 'Đang học',
              gpa: 8.5,
              academicRank: 'Khá',
              conductRank: 'Tốt'
            },
            {
              academicYear: '2024 – 2025',
              className: 'Lớp 10A1',
              schoolName: 'Trường THPT Chuyên “Học Lại”',
              status: 'Hoàn thành',
              gpa: 8.8,
              academicRank: 'Tốt',
              conductRank: 'Tốt'
            },
            {
              academicYear: '2023 – 2024',
              className: 'Lớp 9A1',
              schoolName: 'Trường THCS Giảng Võ',
              status: 'Hoàn thành',
              gpa: 9.1,
              academicRank: 'Xuất sắc',
              conductRank: 'Tốt'
            }
          ]
        : [
            {
              academicYear: '2025 – 2026',
              className: 'Lớp 8A2',
              schoolName: 'Trường THCS Nguyễn Trãi',
              status: 'Đang học',
              gpa: 8.6,
              academicRank: 'Khá',
              conductRank: 'Tốt'
            },
            {
              academicYear: '2024 – 2025',
              className: 'Lớp 7A2',
              schoolName: 'Trường THCS Nguyễn Trãi',
              status: 'Hoàn thành',
              gpa: 8.5,
              academicRank: 'Tốt',
              conductRank: 'Tốt'
            }
          ]
    };
  },

  async getChildTimetable(studentId: string, weekday?: number): Promise<ChildTimetableItem[]> {
    try {
      const url = `/api/parent/children/${studentId}/timetable${weekday ? `?weekday=${weekday}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [
      { weekday: 2, periodNo: 1, periodName: 'Tiết 1', startTime: '07:00', endTime: '07:45', subjectName: 'Toán', subjectCode: 'TOAN', teacherName: 'Thầy Trần Quốc Huy', roomName: 'A203', session: 'morning' },
      { weekday: 2, periodNo: 2, periodName: 'Tiết 2', startTime: '07:50', endTime: '08:35', subjectName: 'Ngữ văn', subjectCode: 'VAN', teacherName: 'Cô Lê Thị Mai', roomName: 'A203', session: 'morning' },
      { weekday: 2, periodNo: 3, periodName: 'Tiết 3', startTime: '08:45', endTime: '09:30', subjectName: 'Tiếng Anh', subjectCode: 'ANH', teacherName: 'Cô Phạm Minh Thư', roomName: 'A203', session: 'morning' },
      { weekday: 2, periodNo: 4, periodName: 'Tiết 4', startTime: '09:35', endTime: '10:20', subjectName: 'Lịch sử', subjectCode: 'SU', teacherName: 'Cô Phan Hoàng Oanh', roomName: 'B201', session: 'morning' },
      { weekday: 2, periodNo: 5, periodName: 'Tiết 5', startTime: '10:30', endTime: '11:15', subjectName: 'Tin học', subjectCode: 'TIN', teacherName: 'Cô Đặng Thu Trang', roomName: 'B201', session: 'morning' },
      { weekday: 3, periodNo: 1, periodName: 'Tiết 1', startTime: '07:00', endTime: '07:45', subjectName: 'Ngữ văn', subjectCode: 'VAN', teacherName: 'Cô Lê Thị Mai', roomName: 'A203', session: 'morning' },
      { weekday: 3, periodNo: 2, periodName: 'Tiết 2', startTime: '07:50', endTime: '08:35', subjectName: 'Toán', subjectCode: 'TOAN', teacherName: 'Thầy Trần Quốc Huy', roomName: 'A203', session: 'morning' },
      { weekday: 3, periodNo: 3, periodName: 'Tiết 3', startTime: '08:45', endTime: '09:30', subjectName: 'Vật lý', subjectCode: 'LY', teacherName: 'Thầy Nguyễn Văn An', roomName: 'B101', session: 'morning' },
      { weekday: 3, periodNo: 4, periodName: 'Tiết 4', startTime: '09:35', endTime: '10:20', subjectName: 'Địa lý', subjectCode: 'DIA', teacherName: 'Cô Đặng Thu Trang', roomName: 'B201', session: 'morning' },
      { weekday: 3, periodNo: 5, periodName: 'Tiết 5', startTime: '10:30', endTime: '11:15', subjectName: 'Ngữ văn', subjectCode: 'VAN', teacherName: 'Cô Lê Thị Mai', roomName: 'A203', session: 'morning' }
    ];
  },

  async getChildGrades(studentId: string, semester?: string, academicYear?: string): Promise<ChildGradesSummary> {
    try {
      const params = new URLSearchParams();
      if (semester) params.append('semester', semester);
      if (academicYear) params.append('academicYear', academicYear);
      const url = `/api/parent/children/${studentId}/grades?${params.toString()}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = studentId !== '22222222-2222-2222-2222-222222222222';
    return {
      academicYear: academicYear || '2025 – 2026',
      semester: semester || 'Học kỳ I',
      overallGpa: isPrimary ? 8.6 : 8.4,
      academicRank: 'Tốt',
      conductRank: 'Tốt',
      honorTitle: 'Học sinh giỏi',
      classPosition: isPrimary ? 4 : 8,
      totalStudents: isPrimary ? 42 : 40,
      subjects: isPrimary
        ? [
            {
              subjectName: 'Ngữ văn',
              subjectCode: 'VAN',
              teacherName: 'Cô Lê Thu Hà',
              oralScores: [8.5],
              quiz15MinScores: [8.5],
              test45MinScores: [8.5],
              regularScore: 8.5,
              midtermScore: 9.0,
              finalScore: 8.8,
              averageScore: 8.8,
              evaluation: 'Tốt',
              teacherComment: 'Nắm vững kiến thức văn học, viết văn lưu loát và giàu cảm xúc.'
            },
            {
              subjectName: 'Toán',
              subjectCode: 'TOAN',
              teacherName: 'Thầy Nguyễn Văn Minh',
              oralScores: [8.0],
              quiz15MinScores: [8.0],
              test45MinScores: [8.0],
              regularScore: 8.0,
              midtermScore: 8.5,
              finalScore: 8.6,
              averageScore: 8.4,
              evaluation: 'Tốt',
              teacherComment: 'Tư duy logic tốt, hoàn thành đầy đủ bài tập nâng cao.'
            },
            {
              subjectName: 'Tiếng Anh',
              subjectCode: 'ANH',
              teacherName: 'Cô Phạm Thị Mai',
              oralScores: [9.0],
              quiz15MinScores: [9.0],
              test45MinScores: [9.0],
              regularScore: 9.0,
              midtermScore: 9.2,
              finalScore: 9.5,
              averageScore: 9.3,
              evaluation: 'Tốt',
              teacherComment: 'Phát âm chuẩn, giao tiếp tự tin và vốn từ vựng phong phú.'
            },
            {
              subjectName: 'Vật lí',
              subjectCode: 'LY',
              teacherName: 'Thầy Trần Quốc Bảo',
              oralScores: [8.0],
              quiz15MinScores: [8.0],
              test45MinScores: [8.0],
              regularScore: 8.0,
              midtermScore: 8.0,
              finalScore: 8.5,
              averageScore: 8.3,
              evaluation: 'Khá',
              teacherComment: 'Hiểu rõ các định luật cơ học và nhiệt học, cần cẩn thận hơn khi làm trắc nghiệm.'
            },
            {
              subjectName: 'Hóa học',
              subjectCode: 'HOA',
              teacherName: 'Cô Đỗ Mai Lan',
              oralScores: [7.8],
              quiz15MinScores: [7.8],
              test45MinScores: [7.8],
              regularScore: 7.8,
              midtermScore: 8.0,
              finalScore: 8.2,
              averageScore: 8.0,
              evaluation: 'Khá',
              teacherComment: 'Nắm chắc các phản ứng hóa học vô cơ, thao tác thí nghiệm tốt.'
            },
            {
              subjectName: 'Sinh học',
              subjectCode: 'SINH',
              teacherName: 'Thầy Hoàng Trọng Nghĩa',
              oralScores: [8.5],
              quiz15MinScores: [8.5],
              test45MinScores: [8.5],
              regularScore: 8.5,
              midtermScore: 8.7,
              finalScore: 8.8,
              averageScore: 8.7,
              evaluation: 'Tốt',
              teacherComment: 'Tích cực phát biểu xây dựng bài, hiểu sâu về sinh học tế bào.'
            }
          ]
        : [
            {
              subjectName: 'Toán học',
              subjectCode: 'TOAN',
              teacherName: 'Thầy Hoàng Văn Phúc',
              oralScores: [8.5, 9.0],
              quiz15MinScores: [8.0],
              test45MinScores: [8.5],
              regularScore: 8.5,
              midtermScore: 8.2,
              finalScore: 8.8,
              averageScore: 8.5,
              evaluation: 'Tốt',
              teacherComment: 'Có tư duy toán hình tốt, cần cẩn thận hơn trong tính toán số học.'
            },
            {
              subjectName: 'Ngữ văn',
              subjectCode: 'VAN',
              teacherName: 'Cô Nguyễn Thị Loan',
              oralScores: [8.0],
              quiz15MinScores: [8.0],
              test45MinScores: [8.0],
              regularScore: 8.0,
              midtermScore: 8.0,
              finalScore: 8.2,
              averageScore: 8.1,
              evaluation: 'Tốt',
              teacherComment: 'Chăm chú lắng nghe, chữ viết sạch đẹp.'
            },
            {
              subjectName: 'Tiếng Anh',
              subjectCode: 'ANH',
              teacherName: 'Cô Đào Thu Hà',
              oralScores: [9.0],
              quiz15MinScores: [8.5, 9.0],
              test45MinScores: [8.8],
              regularScore: 8.8,
              midtermScore: 8.5,
              finalScore: 9.0,
              averageScore: 8.8,
              evaluation: 'Tốt',
              teacherComment: 'Phát âm chuẩn, vốn từ vựng phong phú.'
            }
          ]
    };
  },

  async getChildAttendance(studentId: string, semester?: string): Promise<ChildAttendanceSummary> {
    try {
      const url = `/api/parent/children/${studentId}/attendance${semester ? `?semester=${semester}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = studentId !== '22222222-2222-2222-2222-222222222222';
    return {
      academicYear: '2025 – 2026',
      semester: semester || 'Học kỳ I',
      totalSessions: 181,
      presentCount: isPrimary ? 177 : 179,
      excusedAbsenceCount: isPrimary ? 3 : 1,
      unexcusedAbsenceCount: isPrimary ? 1 : 0,
      lateArrivalCount: isPrimary ? 2 : 1,
      attendanceRate: isPrimary ? 97.8 : 99.4,
      recentRecords: isPrimary
        ? [
            { date: '14/11/2026', session: 'Sáng', status: 'absent', statusTextVi: 'Vắng học', reason: 'Ốm, có giấy xin phép' },
            { date: '12/11/2026', session: 'Sáng', status: 'late', statusTextVi: 'Đi muộn', reason: 'Vào lớp lúc 07:15' },
            { date: '11/11/2026', session: 'Cả ngày', status: 'present', statusTextVi: 'Có mặt', reason: '-' },
            { date: '10/11/2026', session: 'Cả ngày', status: 'present', statusTextVi: 'Có mặt', reason: '-' },
            { date: '09/11/2026', session: 'Cả ngày', status: 'present', statusTextVi: 'Có mặt', reason: '-' }
          ]
        : [
            { date: '14/11/2026', session: 'Sáng', status: 'present', statusTextVi: 'Có mặt', reason: '-' },
            { date: '13/11/2026', session: 'Sáng', status: 'present', statusTextVi: 'Có mặt', reason: '-' },
            { date: '10/11/2026', session: 'Sáng', status: 'excused', statusTextVi: 'Nghỉ có phép', reason: 'Khám răng định kỳ có đơn' }
          ]
    };
  },

  async getChildExams(studentId: string): Promise<ChildExamItem[]> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}/exams`, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [
      {
        id: '60000000-0000-0000-0000-000000000001',
        subjectName: 'Ngữ văn',
        examName: 'Kiểm tra giữa kỳ – Ngữ văn',
        examDate: '12/11/2026',
        startTime: 'Tiết 3 (08:50 – 09:35)',
        durationMinutes: 45,
        roomName: 'Phòng A203',
        seatNumber: 'SBD-HS110045',
        status: 'upcoming'
      },
      {
        id: '60000000-0000-0000-0000-000000000002',
        subjectName: 'Toán',
        examName: 'Kiểm tra giữa kỳ – Toán',
        examDate: '14/11/2026',
        startTime: 'Tiết 2 (07:50 – 08:35)',
        durationMinutes: 45,
        roomName: 'Phòng A203',
        seatNumber: 'SBD-HS110045',
        status: 'upcoming'
      },
      {
        id: '60000000-0000-0000-0000-000000000003',
        subjectName: 'Tiếng Anh',
        examName: 'Kiểm tra giữa kỳ – Tiếng Anh',
        examDate: '17/11/2026',
        startTime: 'Tiết 4 (09:40 – 10:25)',
        durationMinutes: 45,
        roomName: 'Phòng A203',
        seatNumber: 'SBD-HS110045',
        status: 'upcoming'
      }
    ];
  },

  async createChildPayment(
    studentId: string,
    feeIds: string[],
    paymentMethod = 'vietqr'
  ): Promise<ParentCreatePaymentResponse> {
    const res = await fetch(`/api/parent/children/${studentId}/fees/create-payment`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ feeIds, paymentMethod })
    });
    if (!res.ok) {
      throw new Error('Không thể khởi tạo phiên thanh toán VietQR.');
    }
    return await res.json();
  },

  async getChildPaymentStatus(
    studentId: string,
    transactionId: string
  ): Promise<ParentPaymentStatusResponse> {
    const res = await fetch(`/api/parent/children/${studentId}/fees/payment-status/${transactionId}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      throw new Error('Không thể kiểm tra trạng thái giao dịch.');
    }
    return await res.json();
  },

  async simulateConfirmChildPayment(
    studentId: string,
    transactionId: string
  ): Promise<{ success: boolean; orderCode: number }> {
    const res = await fetch(`/api/parent/children/${studentId}/fees/simulate-confirm/${transactionId}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      throw new Error('Không thể xác nhận đối soát giao dịch.');
    }
    return await res.json();
  },

  async getChildFeeExemptions(studentId: string): Promise<ParentFeeExemptionRequest[]> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}/fees/exemptions`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback empty
    }
    return [];
  },

  async uploadChildFeeExemptionAttachment(
    studentId: string,
    file: File
  ): Promise<{ attachmentUrl: string; attachmentFileName: string; size: number }> {
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/parent/children/${studentId}/fees/exemptions/upload`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.message || 'Không thể tải tệp minh chứng lên máy chủ.');
    }
    return await res.json();
  },

  async createChildFeeExemption(
    studentId: string,
    input: CreateParentFeeExemptionInput
  ): Promise<ParentFeeExemptionRequest> {
    const res = await fetch(`/api/parent/children/${studentId}/fees/exemptions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.message || 'Không thể gửi hồ sơ miễn giảm / gia hạn.');
    }
    return await res.json();
  },

  async getFamilyFeeOverview(academicYear?: string, semester?: string): Promise<FamilyFeeOverview | null> {
    try {
      const params = new URLSearchParams();
      if (academicYear) params.set('academicYear', academicYear);
      if (semester) params.set('semester', semester);
      const query = params.toString();
      const res = await fetch(`/api/parent/fees/family-overview${query ? `?${query}` : ''}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return null;
  },

  async getChildPaymentTransactions(studentId: string): Promise<ParentPaymentTransaction[]> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}/fees/transactions`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [];
  },

  async getChildFeeNotifications(studentId: string): Promise<ParentFeeNotification[]> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}/fees/notifications`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [];
  },

  async exportChildFeesCsv(studentId: string, academicYear?: string, semester?: string): Promise<void> {
    const params = new URLSearchParams();
    if (academicYear) params.set('academicYear', academicYear);
    if (semester) params.set('semester', semester);
    const query = params.toString();
    const url = `/api/parent/children/${studentId}/fees/export${query ? `?${query}` : ''}`;

    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) return;
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `BangKeKhoanThu_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  },

  async getChildProcedures(studentId: string): Promise<ParentUnifiedProcedure[]> {
    try {
      const res = await fetch(`/api/parent/children/${studentId}/procedures`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback empty
    }
    return [];
  },

  async uploadChildProcedureAttachment(
    studentId: string,
    file: File
  ): Promise<{ attachmentUrl: string; attachmentFileName: string; size: number }> {
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`/api/parent/children/${studentId}/procedures/upload`, {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.message || 'Không thể tải tệp minh chứng lên máy chủ.');
    }
    return await res.json();
  },

  async createChildProcedure(
    studentId: string,
    input: CreateParentProcedureInput
  ): Promise<ParentUnifiedProcedure> {
    const res = await fetch(`/api/parent/children/${studentId}/procedures`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.message || 'Không thể tạo thủ tục mới.');
    }
    return await res.json();
  },

  async confirmChildProcedure(studentId: string, procedureKey: string): Promise<ParentUnifiedProcedure> {
    const res = await fetch(
      `/api/parent/children/${studentId}/procedures/${encodeURIComponent(procedureKey)}/confirm`,
      {
        method: 'PUT',
        headers: getAuthHeaders()
      }
    );
    if (!res.ok) {
      throw new Error('Không thể ký xác nhận thủ tục.');
    }
    return await res.json();
  },

  async openChildProcedurePrint(studentId: string, procedureKey: string): Promise<void> {
    const url = `/api/parent/children/${studentId}/procedures/${encodeURIComponent(procedureKey)}/print`;
    try {
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) {
        const html = await res.text();
        const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'width=880,height=920,scrollbars=yes');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        return;
      }
    } catch {
      // Fallback
    }
    window.open(url, '_blank', 'width=880,height=920,scrollbars=yes');
  },

  async openChildReceiptPrint(studentId: string, receiptCode: string): Promise<void> {
    const url = `/api/parent/children/${studentId}/fees/receipts/${encodeURIComponent(receiptCode)}/print`;
    try {
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) {
        const html = await res.text();
        const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'width=920,height=960,scrollbars=yes,status=no,toolbar=no');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        return;
      }
    } catch {
      // Fallback to direct URL if fetch fails
    }
    window.open(url, '_blank', 'width=920,height=960,scrollbars=yes,status=no,toolbar=no');
  },

  async getChildFees(studentId: string, academicYear?: string, semester?: string): Promise<ChildFeeSummary> {
    try {
      const params = new URLSearchParams();
      if (academicYear) params.set('academicYear', academicYear);
      if (semester) params.set('semester', semester);
      const query = params.toString();
      const url = `/api/parent/children/${studentId}/fees${query ? `?${query}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = studentId !== '22222222-2222-2222-2222-222222222222';
    if (isPrimary) {
      return {
        totalAssigned: 3250000,
        totalPaid: 2900000,
        outstandingBalance: 350000,
        nearestDueDate: '20/11/2026',
        feeItems: [
          {
            id: '50000000-0000-0000-0000-000000000001',
            feeName: 'Học phí',
            category: 'Học phí chính khóa',
            amount: 1200000,
            paidAmount: 1200000,
            dueDate: '20/09/2026',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-2026-0915',
            paidDate: '15/09/2026'
          },
          {
            id: '50000000-0000-0000-0000-000000000002',
            feeName: 'Bảo hiểm y tế (BHYT)',
            category: 'Bảo hiểm bắt buộc',
            amount: 563000,
            paidAmount: 563000,
            dueDate: '30/09/2026',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-2026-0916',
            paidDate: '15/09/2026'
          },
          {
            id: '50000000-0000-0000-0000-000000000003',
            feeName: 'Bảo hiểm tai nạn',
            category: 'Bảo hiểm tự nguyện',
            amount: 100000,
            paidAmount: 100000,
            dueDate: '30/09/2026',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-2026-0917',
            paidDate: '15/09/2026'
          },
          {
            id: '50000000-0000-0000-0000-000000000004',
            feeName: 'Quỹ hoạt động lớp',
            category: 'Quỹ lớp & Phong trào',
            amount: 300000,
            paidAmount: 200000,
            dueDate: '20/11/2026',
            status: 'partially_paid',
            statusTextVi: 'Chưa hoàn tất'
          },
          {
            id: '50000000-0000-0000-0000-000000000005',
            feeName: 'Học liệu, tài liệu',
            category: 'Tài liệu học tập',
            amount: 250000,
            paidAmount: 100000,
            dueDate: '20/11/2026',
            status: 'partially_paid',
            statusTextVi: 'Chưa hoàn tất'
          },
          {
            id: '50000000-0000-0000-0000-000000000006',
            feeName: 'Hoạt động trải nghiệm',
            category: 'Hoạt động ngoại khóa',
            amount: 150000,
            paidAmount: 0,
            dueDate: '20/11/2026',
            status: 'unpaid',
            statusTextVi: 'Chưa thanh toán'
          }
        ],
        paymentHistory: [
          {
            id: 'h1',
            date: '10/10/2026',
            title: 'Thanh toán: Quỹ hoạt động lớp',
            amount: 100000,
            receiptNumber: 'BL-2026-1010'
          },
          {
            id: 'h2',
            date: '15/09/2026',
            title: 'Thanh toán: Học phí',
            amount: 1200000,
            receiptNumber: 'BL-2026-0915'
          },
          {
            id: 'h3',
            date: '15/09/2026',
            title: 'Thanh toán: BHYT',
            amount: 563000,
            receiptNumber: 'BL-2026-0916'
          }
        ],
        receipts: [
          {
            id: 'r1',
            receiptNumber: 'BL-2026-0915',
            title: 'Biên lai thanh toán học phí',
            paidDate: '15/09/2026',
            amount: 1200000,
            payerName: 'Trần Thị Lan',
            studentName: 'Nguyễn Minh Anh',
            className: '11A1',
            downloadUrl: '/receipts/BL-2026-0915.pdf'
          },
          {
            id: 'r2',
            receiptNumber: 'BL-2026-0916',
            title: 'Biên lai Bảo hiểm y tế (BHYT)',
            paidDate: '15/09/2026',
            amount: 563000,
            payerName: 'Trần Thị Lan',
            studentName: 'Nguyễn Minh Anh',
            className: '11A1',
            downloadUrl: '/receipts/BL-2026-0916.pdf'
          },
          {
            id: 'r3',
            receiptNumber: 'BL-2026-0917',
            title: 'Biên lai Bảo hiểm tai nạn',
            paidDate: '15/09/2026',
            amount: 100000,
            payerName: 'Trần Thị Lan',
            studentName: 'Nguyễn Minh Anh',
            className: '11A1',
            downloadUrl: '/receipts/BL-2026-0917.pdf'
          }
        ]
      };
    } else {
      return {
        totalAssigned: 2800000,
        totalPaid: 2800000,
        outstandingBalance: 0,
        nearestDueDate: '15/12/2026',
        feeItems: [
          {
            id: '50000000-0000-0000-0000-000000000007',
            feeName: 'Học phí THCS Học kỳ I',
            category: 'Học phí chính khóa',
            amount: 2000000,
            paidAmount: 2000000,
            dueDate: '15/10/2025',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-THCS-0912',
            paidDate: '12/10/2025'
          },
          {
            id: '50000000-0000-0000-0000-000000000008',
            feeName: 'Bảo hiểm y tế',
            category: 'Bảo hiểm',
            amount: 563000,
            paidAmount: 563000,
            dueDate: '30/09/2025',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-THCS-1002',
            paidDate: '25/09/2025'
          },
          {
            id: '50000000-0000-0000-0000-000000000009',
            feeName: 'Quỹ Đội & Hoạt động Đoàn thể',
            category: 'Phong trào',
            amount: 237000,
            paidAmount: 237000,
            dueDate: '15/11/2025',
            status: 'paid',
            statusTextVi: 'Đã thanh toán',
            receiptNumber: 'BL-THCS-1201',
            paidDate: '10/11/2025'
          }
        ],
        paymentHistory: [
          {
            id: 'h4',
            date: '12/10/2025',
            title: 'Thanh toán: Học phí THCS',
            amount: 2000000,
            receiptNumber: 'BL-THCS-0912'
          }
        ],
        receipts: [
          {
            id: 'r4',
            receiptNumber: 'BL-THCS-0912',
            title: 'Biên lai học phí THCS',
            paidDate: '12/10/2025',
            amount: 2000000,
            studentName: 'Nguyễn Hải Đăng',
            className: '8A2'
          }
        ]
      };
    }
  },

  async toggleAnnouncementRead(id: string, isRead?: boolean): Promise<ParentAnnouncement | null> {
    try {
      const query = typeof isRead === 'boolean' ? `?isRead=${isRead}` : '';
      const res = await fetch(`/api/parent/announcements/${id}/read${query}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return null;
  },

  async toggleAnnouncementStar(id: string, isStarred?: boolean): Promise<ParentAnnouncement | null> {
    try {
      const query = typeof isStarred === 'boolean' ? `?isStarred=${isStarred}` : '';
      const res = await fetch(`/api/parent/announcements/${id}/star${query}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return null;
  },

  async acknowledgeAnnouncement(id: string): Promise<ParentAnnouncement | null> {
    try {
      const res = await fetch(`/api/parent/announcements/${id}/acknowledge`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return null;
  },

  async markAllAnnouncementsRead(): Promise<boolean> {
    try {
      const res = await fetch('/api/parent/announcements/read-all', {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async createAnnouncement(input: CreateParentAnnouncementInput): Promise<ParentAnnouncement> {
    const res = await fetch('/api/parent/announcements', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể đăng thông báo mới.');
    }
    return await res.json();
  },

  async uploadAnnouncementAttachment(file: File): Promise<AnnouncementAttachment> {
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/parent/announcements/upload', {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể tải tệp đính kèm.');
    }
    return await res.json();
  },

  async deleteAnnouncement(id: string): Promise<boolean> {
    const res = await fetch(`/api/parent/announcements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.ok;
  },

  async getAnnouncementStats(): Promise<AnnouncementReadStats[]> {
    try {
      const res = await fetch('/api/parent/announcements/stats', { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback empty
    }
    return [];
  },

  async getNotificationPreferences(): Promise<ParentNotificationPreferences> {
    try {
      const res = await fetch('/api/parent/announcements/preferences', { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback defaults
    }
    return {
      receiveFeeAlerts: true,
      receiveProcedureAlerts: true,
      receiveAcademicAlerts: true,
      receiveActivityAlerts: true,
      enableWebRealtime: true,
      enableEmailDigest: true,
      enableZaloSmsUrgent: false
    };
  },

  async updateNotificationPreferences(
    prefs: ParentNotificationPreferences
  ): Promise<ParentNotificationPreferences> {
    const res = await fetch('/api/parent/announcements/preferences', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(prefs)
    });
    if (!res.ok) {
      throw new Error('Không thể lưu cấu hình nhận thông báo.');
    }
    return await res.json();
  },

  async getAnnouncements(studentId?: string, academicYear?: string, search?: string): Promise<ParentAnnouncement[]> {
    try {
      const params = new URLSearchParams();
      if (studentId) params.set('studentId', studentId);
      if (academicYear) params.set('academicYear', academicYear);
      if (search) params.set('search', search);
      const query = params.toString();
      const res = await fetch(`/api/parent/announcements${query ? `?${query}` : ''}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const list: ParentAnnouncement[] = [
      {
        id: '40000000-0000-0000-0000-000000000001',
        title: 'Kế hoạch kiểm tra giữa học kỳ I – Khối 11',
        sender: 'Phòng Giáo vụ',
        publishedAt: 'Hôm nay, 09:30',
        summary: 'Nhà trường thông báo kế hoạch kiểm tra giữa học kỳ I năm học 2025 – 2026 đối với khối 11.',
        content: 'Kính gửi Quý phụ huynh,\n\nNhà trường thông báo kế hoạch kiểm tra giữa học kỳ I năm học 2025 – 2026 đối với khối 11 như sau:\n\nĐề nghị Quý phụ huynh nhắc nhở học sinh ôn tập đầy đủ, chuẩn bị đồ dùng học tập và đi học đúng giờ.',
        isImportant: true,
        isRead: false,
        isNew: true,
        isStarred: false,
        viewsCount: 256,
        iconType: 'calendar',
        category: 'kiem_tra',
        categoryBadge: 'Quan trọng',
        categoryGroup: 'academic',
        attachments: [
          { name: 'Ke_hoach_kiem_tra_GHKI.pdf', size: '1.2 MB', type: 'pdf', url: '/attachments/Ke_hoach_kiem_tra_GHKI.pdf' },
          { name: 'Lich_kiem_tra_khoi_11.xlsx', size: '348 KB', type: 'xlsx', url: '/attachments/Lich_kiem_tra_khoi_11.xlsx' }
        ],
        scheduleItems: [
          { subject: 'Ngữ văn', time: 'Thứ Hai, 18/11/2026 (Tiết 2)', room: 'P.A203' },
          { subject: 'Toán', time: 'Thứ Tư, 20/11/2026 (Tiết 2)', room: 'P.A203' },
          { subject: 'Tiếng Anh', time: 'Thứ Sáu, 22/11/2026 (Tiết 3)', room: 'P.A203' }
        ]
      },
      {
        id: '40000000-0000-0000-0000-000000000002',
        title: 'Thông báo thu học phí học kỳ I',
        sender: 'Phòng Kế toán',
        publishedAt: 'Hôm qua, 16:20',
        summary: 'Thông báo định mức thu học phí và các khoản bảo hiểm học kỳ I năm học 2025 – 2026.',
        content: 'Phòng Kế toán nhà trường thông báo thu các khoản học phí, BHYT và quỹ hoạt động lớp học kỳ I. Phụ huynh vui lòng xem chi tiết tại mục Khoản thu và hoàn tất trước ngày 20/11/2026.',
        isImportant: false,
        isRead: false,
        isNew: true,
        isStarred: false,
        viewsCount: 184,
        iconType: 'coins',
        category: 'hoc_phi',
        categoryBadge: 'Khoản thu',
        categoryGroup: 'fee'
      },
      {
        id: '40000000-0000-0000-0000-000000000003',
        title: 'Họp phụ huynh học kỳ I',
        sender: 'Ban Giám hiệu',
        publishedAt: '07/11/2026',
        summary: 'Kính mời quý phụ huynh học sinh toàn trường tham dự buổi họp phụ huynh học kỳ I.',
        content: 'Trường THPT Chuyên “Học Lại” trân trọng kính mời toàn thể Quý phụ huynh học sinh tham dự buổi Họp phụ huynh đầu năm học kỳ I vào lúc 08h00 Chủ nhật, ngày 15/11/2026 tại phòng học của từng lớp.',
        isImportant: true,
        isRead: true,
        isNew: false,
        isStarred: true,
        viewsCount: 512,
        iconType: 'people',
        category: 'hop_phu_huynh',
        categoryBadge: 'Sự kiện',
        categoryGroup: 'activity'
      },
      {
        id: '40000000-0000-0000-0000-000000000004',
        title: 'Lịch ôn tập và nội dung trọng tâm',
        sender: 'Tổ Ngữ văn',
        publishedAt: '06/11/2026',
        summary: 'Hướng dẫn đề cương ôn tập bài kiểm tra giữa kỳ I môn Ngữ văn khối 11.',
        content: 'Tổ chuyên môn Ngữ văn gửi tới học sinh và phụ huynh đề cương ôn tập trọng tâm cho bài kiểm tra giữa kỳ I gồm các tác phẩm văn học trung đại và kỹ năng viết bài nghị luận xã hội.',
        isImportant: false,
        isRead: true,
        isNew: false,
        isStarred: false,
        viewsCount: 320,
        iconType: 'book',
        category: 'on_tap',
        categoryBadge: 'Học tập',
        categoryGroup: 'academic'
      },
      {
        id: '40000000-0000-0000-0000-000000000005',
        title: 'Thay đổi thời khóa biểu tuần 12',
        sender: 'Phòng Giáo vụ',
        publishedAt: '05/11/2026',
        summary: 'Điều chỉnh một số tiết học tuần 12 do giáo viên tham gia tập huấn chuyên môn.',
        content: 'Nhà trường có sự điều chỉnh thời khóa biểu tuần 12 đối với các lớp khối 11 từ ngày 09/11/2026. Học sinh và phụ huynh xem thời khóa biểu mới cập nhật tại mục Học tập.',
        isImportant: false,
        isRead: true,
        isNew: false,
        isStarred: false,
        viewsCount: 410,
        iconType: 'megaphone',
        category: 'thoi_khoa_bieu',
        categoryBadge: 'Lịch trình',
        categoryGroup: 'schedule'
      },
      {
        id: '40000000-0000-0000-0000-000000000006',
        title: 'Phát động phong trào “Trường học xanh”',
        sender: 'Đoàn trường',
        publishedAt: '03/11/2026',
        summary: 'Tuần lễ trồng cây và phân loại rác thải tại khuôn viên trường học.',
        content: 'Đoàn Thanh niên phát động phong trào "Trường học xanh - Lớp học thân thiện". Kính đề nghị Quý phụ huynh đồng hành, khích lệ các em tích cực tham gia bảo vệ môi trường.',
        isImportant: false,
        isRead: true,
        isNew: false,
        isStarred: false,
        viewsCount: 298,
        iconType: 'leaf',
        category: 'phong_trao',
        categoryBadge: 'Hoạt động',
        categoryGroup: 'activity'
      }
    ];

    for (let i = 7; i <= 28; i++) {
      const groups = ['general', 'schedule', 'academic', 'fee', 'activity'];
      const group = groups[i % groups.length];
      const badges: Record<string, string> = {
        general: 'Thông báo',
        schedule: 'Lịch trình',
        academic: 'Học tập',
        fee: 'Khoản thu',
        activity: 'Hoạt động'
      };
      list.push({
        id: `40000000-0000-0000-0000-00000000${i.toString().padStart(4, '0')}`,
        title: `Thông báo số ${i.toString().padStart(2, '0')}/TB-THPTNT về công tác giáo dục`,
        sender: i % 2 === 0 ? 'Phòng Giáo vụ' : 'Ban Giám hiệu',
        publishedAt: `${(28 - i).toString().padStart(2, '0')}/10/2026`,
        summary: 'Thông báo định kỳ từ Ban Giám hiệu tới học sinh và quý phụ huynh.',
        content: 'Nhà trường trân trọng thông báo tới toàn thể Quý phụ huynh và học sinh về kế hoạch hoạt động và các phong trào thi đua dạy tốt - học tốt.',
        isImportant: i % 7 === 0,
        isRead: true,
        isNew: false,
        isStarred: false,
        viewsCount: 120 + i * 8,
        iconType: 'megaphone',
        category: 'chung',
        categoryBadge: badges[group] || 'Thông báo',
        categoryGroup: group
      });
    }

    return list;
  },

  async getLeaveRequests(studentId?: string): Promise<ParentLeaveRequest[]> {
    try {
      const url = `/api/parent/leave-requests${studentId ? `?studentId=${studentId}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [
      {
        id: '90000000-0000-0000-0000-000000000001',
        studentId: '11111111-1111-1111-1111-111111111111',
        studentName: 'Nguyễn Minh Anh',
        className: '11A1',
        startDate: '14/11/2026',
        endDate: '14/11/2026',
        totalDays: 1,
        reason: 'Ốm',
        status: 'pending',
        statusTextVi: 'Chờ duyệt',
        createdAt: '13/11/2026 – 20:30',
        responseNote: 'Đã gửi đến GVCN Cô Lê Thu Hà lớp 11A1.'
      },
      {
        id: '90000000-0000-0000-0000-000000000002',
        studentId: '11111111-1111-1111-1111-111111111111',
        studentName: 'Nguyễn Minh Anh',
        className: '11A1',
        startDate: '22/10/2026',
        endDate: '23/10/2026',
        totalDays: 2,
        reason: 'Khám bệnh',
        status: 'approved',
        statusTextVi: 'Đã duyệt',
        createdAt: '21/10/2026 – 07:15',
        decidedAt: '21/10/2026 – 09:30',
        decidedBy: 'Cô Lê Thu Hà (GVCN)',
        responseNote: 'GVCN đã tiếp nhận và duyệt đơn. Chúc em sớm bình phục.'
      },
      {
        id: '90000000-0000-0000-0000-000000000003',
        studentId: '11111111-1111-1111-1111-111111111111',
        studentName: 'Nguyễn Minh Anh',
        className: '11A1',
        startDate: '05/10/2026',
        endDate: '05/10/2026',
        totalDays: 1,
        reason: 'Việc gia đình',
        status: 'rejected',
        statusTextVi: 'Từ chối',
        createdAt: '05/10/2026 – 08:30',
        decidedAt: '05/10/2026 – 10:00',
        decidedBy: 'Cô Lê Thu Hà (GVCN)',
        responseNote: 'Đơn gửi sau giờ vào lớp và trùng ngày có bài kiểm tra chung. Phụ huynh vui lòng liên hệ trực tiếp với GVCN.'
      }
    ];
  },

  async uploadLeaveAttachment(file: File): Promise<{ url: string; fileName: string; size: number }> {
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/parent/leave-requests/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    if (!res.ok) throw new Error('Không thể tải tệp minh chứng lên.');
    return res.json();
  },

  async createLeaveRequest(input: CreateLeaveRequestInput): Promise<ParentLeaveRequest> {
    try {
      const res = await fetch('/api/parent/leave-requests', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(input)
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = input.studentId !== '22222222-2222-2222-2222-222222222222';
    return {
      id: String(Date.now()),
      studentId: input.studentId,
      studentName: isPrimary ? 'Nguyễn Minh Anh' : 'Nguyễn Hải Đăng',
      className: isPrimary ? '11A1' : '8A2',
      startDate: input.startDate,
      endDate: input.endDate,
      totalDays: 1,
      reason: input.reason,
      attachmentUrl: input.attachmentUrl,
      status: 'pending',
      statusTextVi: 'Chờ duyệt',
      createdAt: 'Vừa xong',
      responseNote: 'Đã gửi thành công đến giáo viên chủ nhiệm.'
    };
  },

  async confirmLeaveRequest(requestId: string): Promise<ParentLeaveRequest> {
    try {
      const res = await fetch(`/api/parent/leave-requests/${requestId}/confirm`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return {
      id: requestId,
      studentId: '11111111-1111-1111-1111-111111111111',
      studentName: 'Nguyễn Minh Anh',
      className: '11A1',
      startDate: '14/11/2026',
      endDate: '14/11/2026',
      totalDays: 1,
      reason: 'Đơn xin nghỉ phép',
      status: 'pending',
      statusTextVi: 'Chờ duyệt',
      createdAt: 'Hôm nay',
      isConfirmedByParent: true,
      confirmedAt: 'Vừa xong',
      responseNote: 'Phụ huynh đã ký xác nhận trực tuyến trên ứng dụng'
    };
  },

  async getTeacherConversations(studentId?: string): Promise<TeacherConversationItem[]> {
    try {
      const url = `/api/parent/messages/conversations${studentId ? `?studentId=${studentId}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback empty
    }
    return [];
  },

  async getTeacherMessages(studentId?: string, teacherId?: string): Promise<ParentTeacherMessage[]> {
    try {
      const params = new URLSearchParams();
      if (studentId) params.set('studentId', studentId);
      if (teacherId) params.set('teacherId', teacherId);
      const query = params.toString();
      const url = `/api/parent/messages${query ? `?${query}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [
      {
        id: '80000000-0000-0000-0000-000000000001',
        studentId: '11111111-1111-1111-1111-111111111111',
        teacherName: 'Cô Lê Thu Hà',
        teacherRole: 'GVCN Lớp 11A1',
        senderRole: 'teacher',
        message: 'Chào chị Lan, em trao đổi về tình hình học tập của Minh Anh trong tuần qua ạ.',
        timestamp: '09:10',
        isRead: true
      },
      {
        id: '80000000-0000-0000-0000-000000000002',
        studentId: '11111111-1111-1111-1111-111111111111',
        teacherName: 'Cô Lê Thu Hà',
        teacherRole: 'GVCN Lớp 11A1',
        senderRole: 'teacher',
        message: 'Em thấy con có tiến bộ ở môn Toán và Tiếng Anh, nhưng cần dành thêm thời gian ôn lại phần Vật lí để chuẩn bị cho bài kiểm tra sắp tới.',
        timestamp: '09:11',
        isRead: true
      },
      {
        id: '80000000-0000-0000-0000-000000000003',
        studentId: '11111111-1111-1111-1111-111111111111',
        teacherName: 'Cô Lê Thu Hà',
        teacherRole: 'GVCN Lớp 11A1',
        senderRole: 'parent',
        message: 'Dạ, em cảm ơn cô đã thông tin. Gia đình sẽ cùng con sắp xếp thời gian ôn tập lại môn Vật lí. Cô có tài liệu tham khảo thêm không ạ?',
        timestamp: '09:18',
        isRead: true
      },
      {
        id: '80000000-0000-0000-0000-000000000004',
        studentId: '11111111-1111-1111-1111-111111111111',
        teacherName: 'Cô Lê Thu Hà',
        teacherRole: 'GVCN Lớp 11A1',
        senderRole: 'teacher',
        message: 'Cô gửi chị tài liệu ôn tập và đề minh họa nhé.',
        attachmentName: 'Tai_lieu_on_tap_Vat_Li_11.pdf',
        attachmentSize: '2.3 MB',
        attachmentUrl: '/attachments/Tai_lieu_on_tap_Vat_Li_11.pdf',
        timestamp: '09:22',
        isRead: true
      },
      {
        id: '80000000-0000-0000-0000-000000000005',
        studentId: '11111111-1111-1111-1111-111111111111',
        teacherName: 'Cô Lê Thu Hà',
        teacherRole: 'GVCN Lớp 11A1',
        senderRole: 'parent',
        message: 'Dạ em đã nhận được. Em cảm ơn cô nhiều ạ!',
        timestamp: '09:24',
        isRead: true
      }
    ];
  },

  async sendTeacherMessage(
    studentId: string,
    message: string,
    teacherId = 't1',
    teacherName?: string,
    teacherRole?: string,
    attachment?: { attachmentName: string; attachmentSize: string; attachmentUrl: string }
  ): Promise<ParentTeacherMessage> {
    try {
      const res = await fetch('/api/parent/messages', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          studentId,
          message,
          teacherId,
          teacherName,
          teacherRole,
          attachmentName: attachment?.attachmentName,
          attachmentSize: attachment?.attachmentSize,
          attachmentUrl: attachment?.attachmentUrl
        })
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    const isPrimary = studentId !== '22222222-2222-2222-2222-222222222222';
    return {
      id: String(Date.now()),
      studentId,
      teacherId,
      teacherName: teacherName || (isPrimary ? 'Cô Lê Thu Hà' : 'Thầy Hoàng Văn Phúc'),
      teacherRole: teacherRole || (isPrimary ? 'GVCN Lớp 11A1' : 'GVCN Lớp 8A2'),
      senderRole: 'parent',
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: true,
      attachmentName: attachment?.attachmentName,
      attachmentSize: attachment?.attachmentSize,
      attachmentUrl: attachment?.attachmentUrl
    };
  },

  async uploadTeacherMessageAttachment(
    file: File
  ): Promise<{ attachmentName: string; attachmentSize: string; attachmentUrl: string }> {
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/parent/messages/upload', {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể tải tệp đính kèm.');
    }
    return await res.json();
  },

  async getTeacherAppointments(studentId?: string): Promise<TeacherAppointment[]> {
    try {
      const url = `/api/parent/appointments${studentId ? `?studentId=${studentId}` : ''}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback empty
    }
    return [];
  },

  async createTeacherAppointment(input: CreateTeacherAppointmentInput): Promise<TeacherAppointment> {
    const res = await fetch('/api/parent/appointments', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    if (!res.ok) {
      throw new Error('Không thể đặt lịch hẹn.');
    }
    return await res.json();
  },

  async cancelTeacherAppointment(id: string): Promise<boolean> {
    const res = await fetch(`/api/parent/appointments/${id}/cancel`, {
      method: 'PUT',
      headers: getAuthHeaders()
    });
    return res.ok;
  },

  async markTeacherMessagesRead(studentId: string, teacherId: string): Promise<void> {
    try {
      const params = new URLSearchParams({ studentId, teacherId });
      await fetch(`/api/parent/messages/read?${params.toString()}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
    } catch {
      // Ignore
    }
  },

  async getSupportRequests(studentId?: string, search?: string, requestType?: string): Promise<ParentSupportRequest[]> {
    try {
      const params = new URLSearchParams();
      if (studentId) params.set('studentId', studentId);
      if (search && search.trim()) params.set('search', search.trim());
      if (requestType && requestType !== 'all') params.set('requestType', requestType);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/parent/support-requests${qs}`, { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [
      {
        id: '70000000-0000-0000-0000-000000000056',
        requestCode: 'HT00056',
        requestType: 'info',
        requestTypeTextVi: 'Hỗ trợ thông tin học sinh',
        subject: 'Hỗ trợ xác nhận thông tin học sinh',
        description: 'Kính gửi Phòng Đào tạo & Quản lý học sinh, phụ huynh xin giấy xác nhận học sinh đang theo học tại trường THPT Chuyên “Học Lại” để nộp hồ sơ xin visa du lịch gia đình cho em Nguyễn Minh Anh (Lớp 11A1).',
        status: 'processing',
        statusTextVi: 'Đang xử lý',
        createdAt: '08/11/2026',
        responseNote: 'Văn phòng đã nhận yêu cầu và đang lập giấy xác nhận học sinh có đóng dấu của Ban Giám hiệu.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '08/11 – 09:30', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '08/11 – 10:15', state: 'active' },
          { stepName: 'Phản hồi', timestamp: '(Dự kiến: 09/11)', state: 'pending' },
          { stepName: 'Hoàn tất', timestamp: null, state: 'pending' }
        ]
      },
      {
        id: '70000000-0000-0000-0000-000000000055',
        requestCode: 'HT00055',
        requestType: 'fee',
        requestTypeTextVi: 'Hỗ trợ khoản thu',
        subject: 'Thắc mắc về khoản thu học kỳ I',
        description: 'Tôi muốn hỏi rõ hơn về khoản thu Quỹ hoạt động lớp và Hoạt động trải nghiệm, xin nhà trường gửi chi tiết kế hoạch chi thu.',
        status: 'responded',
        statusTextVi: 'Đã phản hồi',
        createdAt: '06/11/2026',
        responseNote: 'Phòng Kế toán đã gửi email bản giải trình kế hoạch hoạt động và dự toán chi tiêu của khối 11. Phụ huynh vui lòng kiểm tra hộp thư.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '06/11 – 08:20', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '06/11 – 09:15', state: 'completed' },
          { stepName: 'Phản hồi', timestamp: '06/11 – 15:40', state: 'completed' },
          { stepName: 'Hoàn tất', timestamp: '06/11 – 16:00', state: 'completed' }
        ]
      },
      {
        id: '70000000-0000-0000-0000-000000000054',
        requestCode: 'HT00054',
        requestType: 'issue',
        requestTypeTextVi: 'Phản ánh vấn đề',
        subject: 'Phản ánh về cơ sở vật chất lớp học',
        description: 'Máy chiếu tại phòng A203 lớp 11A1 bị mờ và quạt trần phía cuối lớp kêu to, mong nhà trường kiểm tra bảo trì sớm để không ảnh hưởng đến việc học của các cháu.',
        status: 'processing',
        statusTextVi: 'Đang xử lý',
        createdAt: '02/11/2026',
        responseNote: 'Bộ phận Cơ sở vật chất đã tiếp nhận và lên lịch kiểm tra, thay bóng chiếu mới vào thứ Bảy tuần này.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '02/11 – 13:45', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '03/11 – 08:30', state: 'active' },
          { stepName: 'Phản hồi', timestamp: '(Dự kiến: 05/11)', state: 'pending' },
          { stepName: 'Hoàn tất', timestamp: null, state: 'pending' }
        ]
      },
      {
        id: '70000000-0000-0000-0000-000000000053',
        requestCode: 'HT00053',
        requestType: 'suggestion',
        requestTypeTextVi: 'Góp ý nhà trường',
        subject: 'Góp ý hoạt động ngoại khóa',
        description: 'Gia đình đề xuất nhà trường tổ chức thêm các buổi hướng nghiệp thực tế tại các trường đại học và doanh nghiệp công nghệ cho học sinh lớp 11.',
        status: 'closed',
        statusTextVi: 'Đã đóng',
        createdAt: '28/10/2026',
        responseNote: 'Cảm ơn ý kiến đóng góp quý báu của phụ huynh. Đoàn trường và Ban Giám hiệu đã đưa nội dung này vào kế hoạch ngoại khóa Học kỳ II.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '28/10 – 10:10', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '29/10 – 14:00', state: 'completed' },
          { stepName: 'Phản hồi', timestamp: '30/10 – 09:30', state: 'completed' },
          { stepName: 'Hoàn tất', timestamp: '31/10 – 11:00', state: 'completed' }
        ]
      },
      {
        id: '70000000-0000-0000-0000-000000000052',
        requestCode: 'HT00052',
        requestType: 'academic',
        requestTypeTextVi: 'Thắc mắc về học tập',
        subject: 'Thắc mắc về đề cương kiểm tra học tập',
        description: 'Xin tài liệu đề cương ôn tập giữa kỳ môn Hóa học và Vật lí.',
        status: 'responded',
        statusTextVi: 'Đã phản hồi',
        createdAt: '20/10/2026',
        responseNote: 'Tổ chuyên môn đã cập nhật đề cương lên Cổng học tập và gửi file đính kèm cho giáo viên bộ môn.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '20/10 – 08:00', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '20/10 – 10:00', state: 'completed' },
          { stepName: 'Phản hồi', timestamp: '20/10 – 16:20', state: 'completed' },
          { stepName: 'Hoàn tất', timestamp: '21/10 – 08:00', state: 'completed' }
        ]
      },
      {
        id: '70000000-0000-0000-0000-000000000051',
        requestCode: 'HT00051',
        requestType: 'fee',
        requestTypeTextVi: 'Hỗ trợ khoản thu',
        subject: 'Xác nhận thông tin bảo hiểm y tế',
        description: 'Gia đình đã có thẻ BHYT diện chính sách, xin làm thủ tục hoàn trả phí BHYT đã đóng tại trường.',
        status: 'responded',
        statusTextVi: 'Đã phản hồi',
        createdAt: '15/10/2026',
        responseNote: 'Phòng Kế toán đã đối chiếu hồ sơ và hoàn trả phí vào tài khoản phụ huynh ngày 18/10/2026.',
        progressSteps: [
          { stepName: 'Đã tiếp nhận', timestamp: '15/10 – 09:00', state: 'completed' },
          { stepName: 'Đang xử lý', timestamp: '16/10 – 11:30', state: 'completed' },
          { stepName: 'Phản hồi', timestamp: '18/10 – 14:00', state: 'completed' },
          { stepName: 'Hoàn tất', timestamp: '18/10 – 15:30', state: 'completed' }
        ]
      }
    ];
  },

  async uploadSupportAttachment(file: File): Promise<{ attachmentName: string; attachmentSize: string; attachmentUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/parent/support-requests/upload', {
      method: 'POST',
      headers,
      body: formData
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể tải lên tệp đính kèm.');
    }
    return await res.json();
  },

  async createSupportRequest(input: CreateSupportRequestInput): Promise<ParentSupportRequest> {
    try {
      const res = await fetch('/api/parent/support-requests', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(input)
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    const typeViMap: Record<string, string> = {
      info: 'Hỗ trợ thông tin học sinh',
      academic: 'Thắc mắc về học tập',
      fee: 'Hỗ trợ khoản thu',
      issue: 'Phản ánh vấn đề',
      suggestion: 'Góp ý nhà trường'
    };

    const nextCode = `HT000${Math.floor(57 + Math.random() * 10)}`;
    const now = new Date();
    const dayStr = String(now.getDate()).padStart(2, '0');
    const monthStr = String(now.getMonth() + 1).padStart(2, '0');
    const hoursStr = String(now.getHours()).padStart(2, '0');
    const minsStr = String(now.getMinutes()).padStart(2, '0');

    return {
      id: String(Date.now()),
      requestCode: nextCode,
      requestType: input.requestType,
      requestTypeTextVi: typeViMap[input.requestType] || 'Hỗ trợ chung',
      subject: input.subject,
      description: input.description,
      status: 'processing',
      statusTextVi: 'Đang xử lý',
      createdAt: `${dayStr}/${monthStr}/${now.getFullYear()}`,
      attachmentName: input.attachmentName,
      responseNote: 'Nhà trường đã tiếp nhận yêu cầu của quý phụ huynh và đang chuyển tiếp bộ phận phụ trách xử lý.',
      progressSteps: [
        { stepName: 'Đã tiếp nhận', timestamp: `${dayStr}/${monthStr} – ${hoursStr}:${minsStr}`, state: 'completed' },
        { stepName: 'Đang xử lý', timestamp: `${dayStr}/${monthStr} – ${hoursStr}:${minsStr}`, state: 'active' },
        { stepName: 'Phản hồi', timestamp: `(Dự kiến: ${dayStr}/${monthStr})`, state: 'pending' },
        { stepName: 'Hoàn tất', timestamp: null, state: 'pending' }
      ]
    };
  },

  async addSupportReply(requestId: string, input: CreateSupportReplyInput): Promise<ParentSupportRequest> {
    const res = await fetch(`/api/parent/support-requests/${requestId}/replies`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể gửi phản hồi.');
    }
    return await res.json();
  },

  async closeSupportRequest(requestId: string): Promise<ParentSupportRequest> {
    const res = await fetch(`/api/parent/support-requests/${requestId}/close`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể đóng yêu cầu.');
    }
    return await res.json();
  },

  async reopenSupportRequest(requestId: string): Promise<ParentSupportRequest> {
    const res = await fetch(`/api/parent/support-requests/${requestId}/reopen`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể mở lại yêu cầu.');
    }
    return await res.json();
  },

  async getSupportFaqs(): Promise<SupportFaq[]> {
    try {
      const res = await fetch('/api/parent/support-faqs', { headers: getAuthHeaders() });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return [];
  },

  async rateSupportRequest(requestId: string, rating: number, comment?: string): Promise<ParentSupportRequest> {
    const res = await fetch(`/api/parent/support-requests/${requestId}/rate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ rating, comment })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || 'Không thể lưu đánh giá.');
    }
    return await res.json();
  }
};
