import { download, date, Empty, Panel, Table, useData } from '../../tv1/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

type Report = {
  attendance: {
    day: string;
    total: number;
    present: number;
    late: number;
    excused: number;
    absent: number;
  }[];
  grades: { subject: string; assessed: number; scores: number; average: number | null }[];
  finance: { name: string; expected: number; collected: number }[] | null;
};

export function SchoolReportsPage() {
  const { data, status } = useData<Report>('tv1/reports');
  if (!data) return status;
  const days = data.attendance.map((r) => [date(r.day), r.total, r.present, r.late, r.excused, r.absent]);
  const money = data.finance?.map((r) => [r.name, r.expected, r.collected, r.expected - r.collected]);
  function report(title: string, headers: string[], rows: (string | number)[][]) {
    return (
      <Panel
        title={title}
        action={
          <button
            className="tv-btn"
            disabled={!rows.length}
            onClick={() => download(title, [headers, ...rows])}
          >
            Xuất CSV
          </button>
        }
      >
        <Table
          headers={headers}
          rows={rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{typeof cell === 'number' ? cell.toLocaleString('vi-VN') : cell}</td>
              ))}
            </tr>
          ))}
        />
      </Panel>
    );
  }
  return (
    <>
      <Panel title="Chuyên cần theo lượt điểm danh đã chốt">
        {days.length ? (
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data.attendance.slice(0, 14).reverse()}>
                <XAxis dataKey="day" tickFormatter={date} fontSize={11} />
                <YAxis allowDecimals={false} />
                <Tooltip labelFormatter={(label) => date(String(label))} />
                <Bar dataKey="present" name="Có mặt" fill="#1877f2" radius={[5, 5, 0, 0]} />
                <Bar dataKey="absent" name="Vắng không phép" fill="#f57773" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty />
        )}
      </Panel>
      {report('Điểm danh', ['Ngày', 'Tổng lượt', 'Có mặt', 'Đi muộn', 'Vắng có phép', 'Không phép'], days)}
      {report(
        'Kết quả đã khóa',
        ['Môn', 'Bài đánh giá', 'Số điểm đã nhập', 'Trung bình / 10'],
        data.grades.map((g) => [g.subject, g.assessed, g.scores, g.average ?? '—']),
      )}
      {money && report('Tài chính (đồng)', ['Đợt thu', 'Phải thu', 'Đã phân bổ', 'Còn lại'], money)}
    </>
  );
}
