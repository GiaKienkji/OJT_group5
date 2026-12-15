-- Requires the shared school schema and TV4 operations migration.
BEGIN;

CREATE TABLE IF NOT EXISTS public.fee_categories (
    id UUID PRIMARY KEY,
    school_id UUID,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'service',
    is_mandatory BOOLEAN NOT NULL DEFAULT true,
    description TEXT,
    order_index INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fee_plans (
    id UUID PRIMARY KEY,
    school_id UUID,
    fee_category_id UUID NOT NULL REFERENCES public.fee_categories(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    grade_level VARCHAR(50) NOT NULL DEFAULT 'Toàn trường',
    standard_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    due_date TIMESTAMPTZ NOT NULL,
    start_date TIMESTAMPTZ,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_fee_records (
    id UUID PRIMARY KEY,
    student_id UUID NOT NULL,
    fee_plan_id UUID NOT NULL REFERENCES public.fee_plans(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'service',
    academic_year VARCHAR(50) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    original_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    discount_reason VARCHAR(250),
    final_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    remaining_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    due_date TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'unpaid',
    status_text_vi VARCHAR(50) NOT NULL DEFAULT 'Chưa thanh toán',
    receipt_code VARCHAR(50),
    paid_at TIMESTAMPTZ,
    payment_method VARCHAR(50),
    description TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
    id UUID PRIMARY KEY,
    transaction_code VARCHAR(50) NOT NULL,
    order_code BIGINT NOT NULL,
    student_id UUID NOT NULL,
    student_fee_record_id UUID,
    fee_record_ids_json TEXT,
    amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'vietqr',
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    provider VARCHAR(50) NOT NULL DEFAULT 'vietqr',
    provider_transaction_id VARCHAR(100),
    bank_account VARCHAR(50),
    bank_name VARCHAR(100),
    transfer_content VARCHAR(250) NOT NULL,
    qr_code_url TEXT,
    paid_at TIMESTAMPTZ,
    failure_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.electronic_receipts (
    id UUID PRIMARY KEY,
    receipt_code VARCHAR(50) NOT NULL UNIQUE,
    form_number VARCHAR(30) NOT NULL DEFAULT '01GTTT0/001',
    serial_number VARCHAR(30) NOT NULL DEFAULT 'SOMS/25E',
    student_id UUID NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    student_code VARCHAR(50) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    school_id UUID,
    school_name VARCHAR(200),
    school_tax_code VARCHAR(50),
    fee_items_json TEXT NOT NULL,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount_in_words VARCHAR(250),
    payment_method VARCHAR(100),
    payment_transaction_id UUID,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    is_digitally_signed BOOLEAN NOT NULL DEFAULT true,
    digital_signature TEXT,
    signer_name VARCHAR(200),
    verification_qr_url TEXT,
    pdf_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_fee_exemption_requests (
    id UUID PRIMARY KEY,
    student_id UUID NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    student_code VARCHAR(50) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    category_code VARCHAR(50) NOT NULL DEFAULT 'HOC_PHI',
    policy_type VARCHAR(50) NOT NULL DEFAULT 'mien_100',
    policy_type_name VARCHAR(250) NOT NULL,
    discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 100,
    reason TEXT NOT NULL,
    attachment_url TEXT,
    attachment_file_name VARCHAR(200),
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    status_text_vi VARCHAR(100) NOT NULL DEFAULT 'Chờ phòng Kế toán duyệt',
    reviewed_by VARCHAR(150),
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    approved_discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_transactions ADD COLUMN IF NOT EXISTS initiated_by uuid;
ALTER TABLE public.payment_transactions ADD COLUMN IF NOT EXISTS settled_reference text;
CREATE SEQUENCE IF NOT EXISTS tv4.portal_order_code START WITH 100000000 MAXVALUE 9007199254740991;
CREATE UNIQUE INDEX IF NOT EXISTS portal_settled_reference
    ON public.payment_transactions(provider, settled_reference) WHERE settled_reference IS NOT NULL;

INSERT INTO public.fee_categories(id,code,name,type)
VALUES
 ('10000000-0000-0000-0000-000000000001','BHYT','Bảo hiểm y tế','insurance'),
 ('10000000-0000-0000-0000-000000000002','DICH_VU','Khoản dịch vụ theo quy định','service'),
 ('10000000-0000-0000-0000-000000000003','TRAI_NGHIEM','Hoạt động trải nghiệm','activity'),
 ('10000000-0000-0000-0000-000000000004','HOC_PHI','Học phí chính khóa','tuition')
ON CONFLICT (id) DO NOTHING;

CREATE VIEW tv4.portal_fee_balances WITH (security_invoker=true) AS
SELECT l.id,l.student_id,l.fee_plan_id,l.title,l.category,l.academic_year,l.semester,
       l.original_amount,l.discount_amount,l.discount_reason,l.final_amount,l.paid_amount,l.remaining_amount,
       l.due_date,l.status,l.status_text_vi,l.receipt_code,l.paid_at,l.payment_method,l.description,l.notes,l.created_at,l.updated_at
FROM public.student_fee_records l
UNION ALL
SELECT ch.id,ch.student_id,f.id,
       CASE WHEN f.name=ft.name THEN ft.name ELSE f.name || ' · ' || ft.name END,
       CASE upper(ft.code) WHEN 'HOC_PHI' THEN 'tuition' WHEN 'BHYT' THEN 'insurance'
           WHEN 'TRAI_NGHIEM' THEN 'activity' ELSE 'service' END,
       y.name, CASE sem.ordinal WHEN 1 THEN 'Học kỳ I' WHEN 2 THEN 'Học kỳ II' ELSE COALESCE(sem.name,'Cả năm') END,
       ch.amount,ch.discount,CASE WHEN ch.discount>0 THEN 'Miễn giảm khoản thu' END,
       ch.amount-ch.discount,COALESCE(b.paid,0),ch.amount-ch.discount-COALESCE(b.paid,0),
       COALESCE((COALESCE(ch.due_on,f.due_on)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'), 'infinity'::timestamptz),
       CASE WHEN ch.amount-ch.discount<=COALESCE(b.paid,0) THEN 'paid'
            WHEN COALESCE(b.paid,0)>0 THEN 'partially_paid' ELSE 'unpaid' END,
       CASE WHEN ch.amount=ch.discount THEN 'Đã miễn giảm 100%'
            WHEN ch.amount-ch.discount<=COALESCE(b.paid,0) THEN 'Đã thanh toán'
            WHEN COALESCE(b.paid,0)>0 THEN 'Đã thanh toán một phần' ELSE 'Chưa thanh toán' END,
       last_payment.receipt_code,last_payment.paid_at,last_payment.method,ch.note,NULL::text,ch.created_at,ch.created_at
FROM public.student_charges ch JOIN public.fee_campaigns f ON f.id=ch.campaign_id
JOIN public.fee_types ft ON ft.id=ch.fee_type_id AND ft.school_id=f.school_id
JOIN public.academic_years y ON y.id=f.academic_year_id AND y.school_id=f.school_id
LEFT JOIN tv4.campaign_details detail ON detail.campaign_id=f.id AND detail.school_id=f.school_id
LEFT JOIN public.semesters sem ON sem.id=detail.semester_id
LEFT JOIN LATERAL (
    SELECT sum(a.amount) AS paid FROM public.payment_allocations a
    JOIN public.payments p ON p.id=a.payment_id AND p.school_id=f.school_id AND p.status IN ('verified','refunded')
    WHERE a.charge_id=ch.id
) b ON true
LEFT JOIN LATERAL (
    SELECT r.receipt_code,p.paid_at,p.method FROM public.payment_allocations a
    JOIN public.payments p ON p.id=a.payment_id AND p.school_id=f.school_id AND p.status IN ('verified','refunded')
    LEFT JOIN tv4.receipts r ON r.payment_id=p.id AND r.school_id=p.school_id
    WHERE a.charge_id=ch.id ORDER BY p.paid_at DESC,p.id DESC LIMIT 1
) last_payment ON true;

CREATE VIEW tv4.portal_fee_receipts WITH (security_invoker=true) AS
SELECT l.id,l.receipt_code,l.form_number,l.serial_number,l.student_id,l.student_name,l.student_code,l.class_name,
       l.school_id,l.school_name,l.school_tax_code,l.fee_items_json,l.total_amount,l.total_amount_in_words,
       l.payment_method,l.payment_transaction_id,l.issued_at,l.is_digitally_signed,l.digital_signature,
       l.signer_name,l.verification_qr_url,l.pdf_url,l.created_at
FROM public.electronic_receipts l
UNION ALL
SELECT r.id,r.receipt_code,'01GTTT0/001','SOMS/' || to_char(r.issued_at,'YY') || 'E',
       r.student_id,r.snapshot->>'StudentName',r.snapshot->>'StudentCode',COALESCE(r.snapshot->>'ClassName',''),
       r.school_id,COALESCE(r.snapshot->>'SchoolName',s.name),'',
       COALESCE((r.snapshot->'Items')::text,jsonb_build_array(jsonb_build_object('title','Khoản thu học đường','amount',r.amount))::text),
       r.amount,'',CASE r.snapshot->>'Method' WHEN 'cash' THEN 'Tiền mặt' WHEN 'gateway' THEN 'Thanh toán trực tuyến'
                   ELSE 'Chuyển khoản' END,r.payment_id,r.issued_at,false,NULL,NULL,NULL,NULL,r.issued_at
FROM tv4.receipts r JOIN public.schools s ON s.id=r.school_id;

REVOKE ALL ON tv4.portal_fee_balances,tv4.portal_fee_receipts FROM PUBLIC;
COMMIT;
