CREATE TABLE public.parent_leave_workflow (
    request_id uuid PRIMARY KEY REFERENCES public.workflow_requests(id) ON DELETE CASCADE,
    class_id uuid NOT NULL REFERENCES public.classes(id),
    attachment_name text
);

ALTER TABLE public.parent_leave_workflow ENABLE ROW LEVEL SECURITY;
