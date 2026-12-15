import { useAuth } from '../../../context/AuthContext';
import { useState } from 'react';
import { api, date, Empty, fields, Panel, Table, useData, useSave, type Setting } from '../../tv1/api';
import { states } from '../services/managementApi';

type Year = { id: string; name: string };
type Plans = {
  years: Year[];
  teachers: { id: string; fullName: string }[];
  classes: (Year & {
    academicYearId: string;
    teacher?: string;
    homeroomStaffId?: string;
    revision: number;
  })[];
  assignments: (Year & {
    academicYearId: string;
    fullName: string;
    subjectName: string;
    weeklyPeriods: number;
    semester: string;
    classId: string;
    subjectId: string;
    semesterId: string;
    staffId: string;
    revision: number;
    status: string;
  })[];
  departments: {
    id: string;
    title: string;
    department: string;
    description?: string;
    start: string;
    end: string;
    decision?: string;
    note?: string;
  }[];
};
export function AcademicPlansPage() {
  const { user, hasPermission } = useAuth();
  const suffix = '?schoolId=' + user?.schoolId;
  const plans = useData<Plans>('tv1/plans');
  const settings = useData<Setting[]>('tv1/settings/education');
  const [selected, setSelected] = useState('');
  const { run, busy } = useSave();
  if (!plans.data) return plans.status;
  const { years, classes, assignments, departments } = plans.data;
  const teacherSelect = (value?: string) => (
    <select name="staffId" required defaultValue={value || ''} aria-label="Chọn giáo viên">
      <option value="">Chọn giáo viên</option>
      {plans.data?.teachers.map((t) => (
        <option key={t.id} value={t.id}>
          {t.fullName}
        </option>
      ))}
    </select>
  );
  const year = selected || years[0]?.id;
  const record = settings.data?.find((s) => s.id === year);
  const plan = JSON.parse(record?.data || '{}');
  return (
    <>
      <Panel
        title="Kế hoạch nhà trường"
        action={
          <select value={year} onChange={(e) => setSelected(e.target.value)}>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </select>
        }
      >
        {settings.status}
        {!year && <Empty>Chưa có năm học.</Empty>}
        {settings.data && year && (
          <form
            className="tv-form"
            key={year}
            onSubmit={(event) => {
              event.preventDefault();
              const input = fields(event.currentTarget);
              void run(async () => {
                await api('tv1/settings/education/' + year, 'PUT', input);
                settings.reload();
              });
            }}
          >
            <label className="wide">
              Mục tiêu năm học
              <textarea name="goals" defaultValue={plan.goals} required />
            </label>
            <label className="wide">
              Nội dung triển khai
              <textarea name="content" defaultValue={plan.content} required />
            </label>
            <button className="tv-btn primary" disabled={busy}>
              Lưu kế hoạch
            </button>
          </form>
        )}
      </Panel>
      <Panel title="Phân công giảng dạy">
        <Table
          headers={['Lớp', 'Giáo viên', 'Môn', 'Học kỳ', 'Tiết/tuần', '']}
          rows={assignments
            .filter((a) => a.academicYearId === year)
            .map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.fullName}</td>
                <td>{a.subjectName}</td>
                <td>{a.semester}</td>
                <td>{a.weeklyPeriods}</td>
                <td>
                  {hasPermission('teaching_assignments.manage') && (
                    <form
                      className="tv-row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const input = fields(e.currentTarget);
                        void run(async () => {
                          await api('academic/teaching-assignments/' + a.id + suffix, 'PUT', {
                            classId: a.classId,
                            subjectId: a.subjectId,
                            semesterId: a.semesterId,
                            staffId: input.staffId,
                            revision: a.revision,
                            weeklyPeriods: Number(input.periods),
                            status: 'active',
                          });
                          plans.reload();
                        }, 'Đã trình duyệt thay đổi phân công.');
                      }}
                    >
                      {teacherSelect(a.staffId)}
                      <input
                        required
                        name="periods"
                        aria-label="Tiết mỗi tuần"
                        type="number"
                        min={1}
                        className="w-20"
                        defaultValue={a.weeklyPeriods}
                      />
                      <button disabled={busy} className="tv-btn">
                        Trình duyệt
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
        />
      </Panel>
      <Panel title="Chủ nhiệm">
        <Table
          headers={['Lớp', 'Giáo viên chủ nhiệm', '']}
          rows={classes
            .filter((c) => c.academicYearId === year)
            .map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.teacher || 'Chưa phân công'}</td>
                <td>
                  {hasPermission('homeroom.assign') && (
                    <form
                      className="tv-row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const input = fields(e.currentTarget);
                        if (confirm('Thay đổi giáo viên chủ nhiệm?'))
                          void run(async () => {
                            await api('academic/classes/' + c.id + '/homeroom-assignments' + suffix, 'POST', {
                              staffId: input.staffId,
                              revision: c.revision,
                            });
                            plans.reload();
                          });
                      }}
                    >
                      {teacherSelect(c.homeroomStaffId)}
                      <button disabled={busy} className="tv-btn">
                        Phân công
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
        />
      </Panel>
      <Panel title="Kế hoạch tổ đang hoạt động">
        {departments.length === 0 && <Empty />}
        {departments.map((p) => (
          <div className="tv-list" key={p.id}>
            <h3>
              {p.department} · {p.title}
            </h3>
            <small>
              {date(p.start)} – {date(p.end)}
            </small>
            <p>{p.description}</p>
            {p.decision && (
              <p>
                {states[p.decision]} · {p.note}
              </p>
            )}
            <form
              className="tv-row"
              onSubmit={(e) => {
                e.preventDefault();
                const input = fields(e.currentTarget);
                if (confirm('Lưu quyết định xét duyệt?'))
                  void run(async () => {
                    await api('tv1/plans/' + p.id, 'PUT', input);
                    plans.reload();
                  });
              }}
            >
              <select name="decision">
                <option value="approved">Phê duyệt</option>
                <option value="rejected">Từ chối</option>
              </select>
              <input name="note" required placeholder="Nhận xét" />
              <button className="tv-btn primary" disabled={busy}>
                Xác nhận
              </button>
            </form>
          </div>
        ))}
      </Panel>
    </>
  );
}
