-- ==============================================================================
-- SOMS (School Operations Management System)
-- SCRIPT: 04_approval_engine.sql
-- MỤC TIÊU: ĐỘNG CƠ PHÊ DUYỆT ĐA CẤP & LIÊN MODULE DÙNG CHUNG (TV1 -> TV5)
-- CÁC MÃ CHỨC NĂNG: MGT-07 -> MGT-13, MGT-21, MGT-22, MGT-35
-- ==============================================================================

-- 1. MỞ RỘNG BẢNG APPROVAL_REQUESTS (HỖ TRỢ ĐA HÌNH & WORKFLOW NHIỀU BƯỚC)
ALTER TABLE IF EXISTS public.approval_requests 
    ADD COLUMN IF NOT EXISTS current_step INT NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS total_steps INT NOT NULL DEFAULT 2,
    ADD COLUMN IF NOT EXISTS step_name_vi VARCHAR(100) DEFAULT 'Chờ Ban Giám Hiệu phê duyệt',
    ADD COLUMN IF NOT EXISTS approver_role_required VARCHAR(50) DEFAULT 'school_management',
    ADD COLUMN IF NOT EXISTS delegated_to_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delegation_note TEXT,
    ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb;

-- MỞ RỘNG BẢNG APPROVAL_HISTORIES (VẾT KIỂM TOÁN LỊCH SỬ MGT-35)
ALTER TABLE IF EXISTS public.approval_histories
    ADD COLUMN IF NOT EXISTS actor_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS actor_role VARCHAR(100),
    ADD COLUMN IF NOT EXISTS step_number INT DEFAULT 1,
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- 2. BẢNG QUẢN LÝ ỦY QUYỀN PHÊ DUYỆT BGH (APPROVAL DELEGATIONS)
CREATE TABLE IF NOT EXISTS public.approval_delegations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    principal_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    delegatee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    delegatee_role VARCHAR(100) NOT NULL DEFAULT 'Phó Hiệu trưởng',
    request_types TEXT[] NOT NULL DEFAULT '{}', -- Danh sách mã loại đơn được ủy quyền
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. INDEXES TỐI ƯU TRUY VẤN
CREATE INDEX IF NOT EXISTS idx_approval_requests_school_status ON public.approval_requests(school_id, status);
CREATE INDEX IF NOT EXISTS idx_approval_requests_requester ON public.approval_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_approval_requests_type ON public.approval_requests(request_type);
CREATE INDEX IF NOT EXISTS idx_approval_histories_request ON public.approval_histories(request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_approval_delegations_active ON public.approval_delegations(school_id, is_active, start_date, end_date);

-- 4. VIEW TỔNG HỢP CHO CÁC MODULE (TV2, TV3, TV4, TV5 DÙNG CHUNG)
CREATE OR REPLACE VIEW public.v_approval_requests_detailed AS
SELECT 
    ar.id,
    ar.school_id,
    ar.request_code,
    ar.request_type,
    ar.requester_id,
    p.full_name AS requester_name,
    p.phone AS requester_phone,
    ar.title,
    ar.description,
    ar.status,
    ar.priority,
    ar.current_step,
    ar.total_steps,
    ar.step_name_vi,
    ar.approver_role_required,
    ar.delegated_to_id,
    dp.full_name AS delegated_to_name,
    ar.attachments,
    ar.payload_json,
    ar.created_at,
    ar.final_decision_at,
    (
        SELECT jsonb_agg(
            jsonb_build_object(
                'id', ah.id,
                'action', ah.action,
                'actorName', COALESCE(ah.actor_name, ap.full_name, 'Hệ thống'),
                'actorRole', ah.actor_role,
                'stepNumber', ah.step_number,
                'note', ah.note,
                'createdAt', ah.created_at
            ) ORDER BY ah.created_at ASC
        )
        FROM public.approval_histories ah
        LEFT JOIN public.profiles ap ON ap.id = ah.performed_by
        WHERE ah.request_id = ar.id
    ) AS histories
FROM public.approval_requests ar
LEFT JOIN public.profiles p ON p.id = ar.requester_id
LEFT JOIN public.profiles dp ON dp.id = ar.delegated_to_id;

-- 5. ROW LEVEL SECURITY (RLS) POLICIES CHO ĐỘNG CƠ PHÊ DUYỆT
ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_delegations ENABLE ROW LEVEL SECURITY;

-- Policy 1: Ban Giám Hiệu và Quản trị viên có toàn quyền đọc/ghi trên trường của họ
CREATE POLICY p_approvals_bgh_full_access ON public.approval_requests
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.school_memberships sm
            WHERE sm.user_id = auth.uid()
              AND sm.school_id = approval_requests.school_id
              AND sm.status = 'active'
              AND sm.role_code IN ('school_management', 'system_admin')
        )
    );

-- Policy 2: Người làm đơn (GV, HS, NV) xem được hồ sơ của chính mình
CREATE POLICY p_approvals_requester_read ON public.approval_requests
    FOR SELECT
    TO authenticated
    USING (requester_id = auth.uid());

-- Policy 3: Người làm đơn có quyền tạo mới tờ trình
CREATE POLICY p_approvals_requester_insert ON public.approval_requests
    FOR INSERT
    TO authenticated
    WITH CHECK (requester_id = auth.uid());

-- Policy 4: Vết lịch sử phê duyệt - Người có quyền xem đơn thì xem được lịch sử của đơn đó
CREATE POLICY p_approval_histories_read ON public.approval_histories
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.approval_requests ar
            WHERE ar.id = approval_histories.request_id
        )
    );

-- Policy 5: Quản trị ủy quyền BGH
CREATE POLICY p_approval_delegations_bgh ON public.approval_delegations
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.school_memberships sm
            WHERE sm.user_id = auth.uid()
              AND sm.school_id = approval_delegations.school_id
              AND sm.status = 'active'
              AND sm.role_code IN ('school_management', 'system_admin')
        )
    );

-- 6. TRIGGER TỰ ĐỘNG GHI NHẬN AUDIT LOG KHI ĐỔI TRẠNG THÁI HỒ SƠ
CREATE OR REPLACE FUNCTION public.fn_audit_approval_decision()
RETURNS TRIGGER AS $$
BEGIN
    IF (OLD.status IS DISTINCT FROM NEW.status) THEN
        INSERT INTO public.audit_logs (
            school_id,
            action,
            entity_type,
            entity_id,
            details,
            created_at
        ) VALUES (
            NEW.school_id,
            CASE 
                WHEN NEW.status = 'approved' THEN 'APPROVE_REQUEST'
                WHEN NEW.status = 'rejected' THEN 'REJECT_REQUEST'
                WHEN NEW.status = 'cancelled' THEN 'CANCEL_REQUEST'
                ELSE 'UPDATE_REQUEST_STATUS'
            END,
            'approval_request',
            NEW.id::text,
            'Hồ sơ [' || NEW.request_code || '] chuyển trạng thái từ ' || OLD.status || ' sang ' || NEW.status || '. Tiêu đề: ' || NEW.title,
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_approval_decision ON public.approval_requests;
CREATE TRIGGER trg_audit_approval_decision
    AFTER UPDATE OF status ON public.approval_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_audit_approval_decision();
