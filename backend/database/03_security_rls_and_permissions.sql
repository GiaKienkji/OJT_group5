-- ==============================================================================
-- SOMS (School Operations Management System)
-- MIGRATION 03: ROW LEVEL SECURITY (RLS) & CHUẨN HÓA PHÂN QUYỀN RBAC 9 VAI TRÒ
-- ==============================================================================

-- 1. BẬT ROW LEVEL SECURITY (RLS) CHO TẤT CẢ CÁC BẢNG LÕI
ALTER TABLE IF EXISTS public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.school_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.approval_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.school_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 2. HÀM TIỆN ÍCH KIỂM TRA QUYỀN TRUY CẬP TRONG SUPABASE / POSTGRESQL
CREATE OR REPLACE FUNCTION public.current_user_has_role(required_role TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.school_memberships sm
        WHERE sm.user_id = auth.uid()
          AND sm.role_code = required_role
          AND sm.status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_system_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.current_user_has_role('system_admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_school_management()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.current_user_has_role('school_management') OR public.is_system_admin();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. CHÍNH SÁCH BẢO MẬT (POLICIES)

-- Profiles: Người dùng đọc được chính mình; System Admin & BGH đọc được toàn trường
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT USING (
        id = auth.uid() OR public.is_school_management()
    );

DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles
    FOR ALL USING (
        public.is_system_admin()
    );

-- User Sessions: Người dùng chỉ thấy và hủy phiên của chính mình; Admin toàn quyền quản lý
DROP POLICY IF EXISTS "user_sessions_owner_select" ON public.user_sessions;
CREATE POLICY "user_sessions_owner_select" ON public.user_sessions
    FOR SELECT USING (
        user_id = auth.uid() OR public.is_system_admin()
    );

DROP POLICY IF EXISTS "user_sessions_owner_delete" ON public.user_sessions;
CREATE POLICY "user_sessions_owner_delete" ON public.user_sessions
    FOR UPDATE USING (
        user_id = auth.uid() OR public.is_system_admin()
    );

-- Approval Requests: Người tạo thấy đơn của mình; BGH duyệt toàn trường; Người được giao thấy đơn
DROP POLICY IF EXISTS "approval_requests_select" ON public.approval_requests;
CREATE POLICY "approval_requests_select" ON public.approval_requests
    FOR SELECT USING (
        requester_id = auth.uid() 
        OR current_approver_id = auth.uid()
        OR public.is_school_management()
    );

DROP POLICY IF EXISTS "approval_requests_insert" ON public.approval_requests;
CREATE POLICY "approval_requests_insert" ON public.approval_requests
    FOR INSERT WITH CHECK (
        requester_id = auth.uid()
    );

DROP POLICY IF EXISTS "approval_requests_decision" ON public.approval_requests;
CREATE POLICY "approval_requests_decision" ON public.approval_requests
    FOR UPDATE USING (
        public.is_school_management() OR current_approver_id = auth.uid()
    );

-- Audit Logs: Chỉ System Admin và BGH được xem; Backend/Trigger ghi
DROP POLICY IF EXISTS "audit_logs_read" ON public.audit_logs;
CREATE POLICY "audit_logs_read" ON public.audit_logs
    FOR SELECT USING (
        public.is_school_management()
    );

-- 4. ĐỒNG BỘ 9 VAI TRÒ CHUẨN HÓA VÀ ÁNH XẠ MÃ NGHIỆP VỤ (ADM-xx / MGT-xx)
INSERT INTO public.roles (code, name_vi, description) VALUES
('system_admin', 'Quản trị hệ thống', 'Quản trị kỹ thuật, tài khoản người dùng, phân quyền RBAC và an toàn hệ thống'),
('school_management', 'Ban Giám Hiệu', 'Chỉ đạo điều hành toàn diện nhà trường, phê duyệt tờ trình điện tử và báo cáo'),
('academic_affairs', 'Giáo vụ', 'Quản lý hồ sơ học sinh, phân công lớp học, xây dựng dự thảo TKB và lịch kiểm tra'),
('head_of_department', 'Tổ trưởng chuyên môn', 'Quản lý sinh hoạt tổ, duyệt giáo án, thẩm định đề thi và điều phối dạy thay'),
('teacher', 'Giáo viên (gồm GVCN)', 'Điểm danh hằng ngày, nhập sổ điểm điện tử, nhận xét học bạ và quản lý lớp chủ nhiệm'),
('accountant', 'Kế toán', 'Quản lý danh mục thu, phát hành thông báo học phí và đối soát thanh toán'),
('facility_staff', 'Nhân viên CSVC', 'Quản lý thiết bị phòng học, phòng thí nghiệm, theo dõi bảo trì và kiểm định an toàn'),
('student', 'Học sinh', 'Xem thời khóa biểu, tra cứu điểm số, theo dõi điểm danh và lịch thi cá nhân'),
('parent', 'Phụ huynh', 'Theo dõi quá trình rèn luyện, kết quả học tập của con, nộp đơn xin nghỉ và đóng học phí')
ON CONFLICT (code) DO UPDATE SET 
    name_vi = EXCLUDED.name_vi, 
    description = EXCLUDED.description;
