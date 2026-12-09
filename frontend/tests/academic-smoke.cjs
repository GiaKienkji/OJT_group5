const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const base = process.env.SOMS_DEMO_URL ?? 'http://localhost:5173';
const password = process.env.SOMS_ACADEMIC_DEMO_PASSWORD;
const executablePath = process.env.SOMS_CHROME_BIN;
if (!password || !executablePath) throw new Error('Set SOMS_ACADEMIC_DEMO_PASSWORD and SOMS_CHROME_BIN for the isolated demo.');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');

const semesterId = '60760000-0000-0000-0000-000000000021';
const linkedAccountId = '60760000-0000-0000-0000-000000000014';

const code = randomBytes(3).toString('hex').toUpperCase();
const firstClass = `6A-${code}`;
const secondClass = `6B-${code}`;
const student = `HS-${code}`;
const studentName = `Học sinh ${code}`;
const subject = `TOAN-${code}`;
const subjectName = `Toán ${code}`;
const weekday = (date) => {
  const value = new Date(date + 'T00:00:00Z').getUTCDay();
  return String(value === 0 ? 7 : value);
};

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' })
  .formatToParts(new Date()).filter(part => ['year', 'month', 'day'].includes(part.type))
  .reduce((parts, part) => ({ ...parts, [part.type]: part.value }), {});
const tomorrow = new Date(Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day) + 1))
  .toISOString().slice(0, 10);

function button(scope, name) {
  return scope.getByRole('button', { name, exact: true });
}
function row(scope, name) {
  return scope.getByRole('row').filter({ has: scope.getByRole('rowheader', { name, exact: true }) });
}
function select(scope, label) {
  return scope.locator('label').filter({ hasText: label }).locator('select');
}
async function login(browser, email) {
  const page = await browser.newPage({ timezoneId: 'Asia/Ho_Chi_Minh' });
  page.setDefaultTimeout(12000);
  await page.goto(new URL('/login', base).href);
  await page.getByPlaceholder('Nhập email hoặc mã tài khoản').fill(email);
  await page.getByPlaceholder('Nhập mật khẩu').fill(password);
  await button(page.locator('form'), 'Đăng nhập').click();
  await page.waitForURL(url => url.pathname.endsWith('/dashboard'));
  return page;
}

async function run() {
  const browser = await chromium.launch({ executablePath, headless: true });
  let page;
  try {
    page = await login(browser, 'giaovu@tv2-demo.invalid');
    const academic = page;
    await button(academic, 'Lớp học').click();
    for (const name of [firstClass, secondClass]) {
      await button(academic, 'Tạo lớp').click();
      await academic.getByLabel('Mã lớp', { exact: true }).fill(name);
      await academic.getByLabel('Tên lớp', { exact: true }).fill(name);
      await select(academic.locator('form').filter({ hasText: 'Lưu lớp' }), 'Chọn khối').selectOption({ label: 'Khối 6' });
      await academic.getByLabel('Sức chứa', { exact: true }).fill('1');
      await button(academic, 'Lưu lớp').click();
      await row(academic, name).waitFor();
    }

    await button(academic, 'Tổng quan').click();
    await button(academic, 'Học sinh').click();
    await button(academic, 'Thêm học sinh').click();
    await academic.getByLabel('Mã học sinh', { exact: true }).fill(student);
    await academic.getByLabel('Họ tên', { exact: true }).fill(studentName);
    await button(academic, 'Lưu hồ sơ').click();
    await row(academic, student).waitFor();
    await academic.reload();
    await button(row(academic, student), 'Chi tiết').click();
    const detail = academic.getByRole('region', { name: 'Chi tiết hồ sơ' });
    await detail.getByText(studentName, { exact: false }).waitFor();
    assert.equal(await button(detail, 'Cập nhật trạng thái').count(), 0);
    assert.equal(await button(detail, 'Tìm tài khoản').count(), 0);
    await button(detail, 'Quay lại danh sách').click();
    await button(row(academic, student), 'Sửa').click();
    const profile = academic.getByRole('region', { name: 'Sửa hồ sơ' });
    await button(profile, 'Cập nhật trạng thái').waitFor();
    await profile.getByLabel('Tìm tài khoản theo họ tên').fill('Học sinh Demo');
    await button(profile, 'Tìm tài khoản').click();
    await profile.locator('select:has(option[value="' + linkedAccountId + '"])').selectOption(linkedAccountId);
    await button(profile, 'Liên kết').click();
    await profile.getByText('Đã liên kết tài khoản học sinh.').waitFor();

    await button(academic, 'Tổng quan').click();
    await button(academic, 'Lớp học').click();
    await button(row(academic, firstClass), 'Ghi danh').click();
    const roster = academic.getByRole('region', { name: `Ghi danh lớp ${firstClass}` });
    await roster.getByLabel('Tìm học sinh chưa có lớp').fill(student);
    await button(roster, 'Tìm học sinh').click();
    await roster.locator('select').first().selectOption({ label: `${student} · ${studentName}` });
    await button(roster, 'Ghi danh').click();
    await roster.getByRole('button', { name: `Chuyển lớp cho ${studentName}` }).click();
    await select(roster, 'Lớp đích cho').selectOption({ label: `${secondClass} · ${secondClass}` });
    await button(roster, 'Xác nhận chuyển').click();
    await roster.getByRole('cell', { name: 'Đã chuyển lớp' }).waitFor();
    console.log('Lớp, hồ sơ, liên kết tài khoản và chuyển lớp đạt.');

    await button(academic, 'Tổng quan').click();
    await button(academic, 'Môn học').click();
    await button(academic, 'Thêm môn học').click();
    await academic.getByLabel('Mã môn', { exact: true }).fill(subject);
    await academic.getByLabel('Tên môn', { exact: true }).fill(subjectName);
    await button(academic, 'Lưu môn học').click();
    await row(academic, subject).waitFor();
    await button(academic, 'Tổng quan').click();
    await button(academic, 'Lớp học').click();
    await button(row(academic, secondClass), 'Phân công').click();
    const assignments = academic.getByRole('region', { name: `Phân công lớp ${secondClass}` });
    await select(assignments, 'Học kỳ').selectOption(semesterId);
    await assignments.getByLabel('Tìm môn đang hoạt động').fill(subject);
    await button(assignments, 'Tìm môn').click();
    await select(assignments, 'Môn để thêm').selectOption({ label: `${subject} · ${subjectName}` });
    await button(assignments, 'Thêm vào chương trình').click();
    await button(assignments, 'Lưu chương trình').click();
    await assignments.getByText('Đã lưu chương trình.').waitFor();
    await button(assignments, 'Thêm phân công').click();
    const assignmentForm = assignments.locator('form').filter({ hasText: 'Lưu phân công' });
    await select(assignmentForm, 'Môn học').selectOption({ label: subjectName });
    await select(assignmentForm, 'Giáo viên').selectOption({ label: 'GVDEMO1 · Giáo viên Demo' });
    await select(assignmentForm, 'Trạng thái').selectOption('active');
    const submittedAssignment = academic.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/academic/teaching-assignments' && response.request().method() === 'POST');
    await button(assignments, 'Lưu phân công').click();
    await assignments.getByText('Đã gửi phân công để duyệt.').waitFor();
    const { id: assignmentRequestId } = await (await submittedAssignment).json();
    const review = await login(browser, 'bgh@tv2-demo.invalid');
    await review.goto(new URL('/management/approvals', base).href);
    const assignmentQueue = review.getByRole('region', { name: 'Phân công giáo viên' });
    await button(assignmentQueue.locator('li').filter({ hasText: secondClass }), 'Xử lý phân công').click();
    const decision = review.waitForResponse(response => new URL(response.url()).pathname.endsWith('/' + assignmentRequestId + '/decision')
      && response.request().method() === 'POST');
    await button(assignmentQueue, 'Duyệt phân công').click();
    assert.equal((await decision).status(), 200);
    await button(academic, 'Chủ nhiệm').click();
    await select(assignments, 'Chủ nhiệm mới').selectOption({ label: 'GVDEMO1 · Giáo viên Demo' });
    await button(assignments, 'Phân công chủ nhiệm').click();
    await assignments.getByText('Đã cập nhật chủ nhiệm.').waitFor();
    console.log('Chương trình, phân công và chủ nhiệm đạt.');

    await button(academic, 'Tổng quan').click();
    await button(academic, 'Thời khóa biểu').click();
    const selectSemester = page => select(page, 'Chọn học kỳ').selectOption(semesterId);
    await selectSemester(academic);
    const options = await academic.evaluate(async term => {
      const response = await fetch('/api/academic/timetables/options?semesterId=' + term, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      if (!response.ok) throw new Error('Không tải được dữ liệu xếp lịch: HTTP ' + response.status);
      return response.json();
    }, semesterId);
    assert.ok(options.assignments.some(item => item.classCode === secondClass && item.subjectName === subjectName), 'Thiếu phân công hoạt động đúng học kỳ');
    assert.ok(options.rooms.some(item => item.code === 'P101'), 'Thiếu phòng khả dụng P101');
    assert.ok(options.periods.length > 0, 'Thiếu định nghĩa tiết học');
    const draftResponse = academic.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/academic/timetables' && response.request().method() === 'POST');
    await button(academic, 'Tạo bản nháp').click();
    const draft = await draftResponse;
    assert.ok(draft.ok(), 'Tạo nháp thất bại: HTTP ' + draft.status());
    const { version: { id: versionId } } = await draft.json();
    await academic.getByText('Đã tạo bản nháp.').waitFor();
    await button(academic, 'Thêm ô lịch').click();
    const form = academic.locator('form').filter({ hasText: 'Lưu ô lịch' });
    await select(form, 'Phân công').selectOption({ label: `${secondClass} · ${subjectName} · Giáo viên Demo` });
    await select(form, 'Ngày trong tuần').selectOption(weekday(tomorrow));
    await select(form, 'Tiết').selectOption('60760000-0000-0000-0000-000000000051');
    await select(form, 'Phòng').selectOption({ label: 'P101' });
    await button(form, 'Lưu ô lịch').click();
    await academic.getByText('Đã lưu ô lịch.').waitFor();
    await button(academic, 'Gửi duyệt').click();
    await academic.getByText('Đã gửi duyệt.').waitFor();

    page = review;
    await review.goto(new URL('/management/approvals', base).href);
    const timetableQueue = review.getByRole('region', { name: 'Thời khóa biểu chờ phê duyệt' });
    await button(timetableQueue, 'Xét duyệt thời khóa biểu').click();
    await review.waitForURL(url => url.searchParams.get('versionId') === versionId);
    await button(review, 'Duyệt').click();
    await review.getByText('Đã duyệt phiên bản.').waitFor();

    page = academic;
    await academic.reload();
    await selectSemester(academic);
    await select(academic, 'Phiên bản').selectOption(versionId);
    await button(academic, 'Công bố').click();
    await academic.getByText('Đã công bố lịch.').waitFor();
    console.log('Tạo lịch, gửi duyệt qua tài khoản Ban giám hiệu và công bố đạt.');

    page = await login(browser, 'hocsinh@tv2-demo.invalid');
    const studentPage = page;
    await studentPage.goto(new URL('/student/timetable', base).href);
    const study = studentPage.getByRole('region', { name: 'Lịch công bố' });
    await study.getByRole('cell', { name: subjectName, exact: true }).waitFor();

    page = academic;
    await button(academic, 'Tổng quan').click();
    await button(academic, 'Dạy thay và đổi tiết').click();
    const substitute = academic.getByRole('region', { name: 'Yêu cầu lịch' });
    await substitute.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    const teacherPage = await login(browser, 'giaovien@tv2-demo.invalid');
    await select(teacherPage, 'Trường').selectOption('60760000-0000-0000-0000-000000000001');
    const leaveForm = teacherPage.locator('form').filter({ hasText: 'Gửi đơn' });
    const leaveTitle = `Đơn nghỉ ${code}`;
    await leaveForm.getByLabel('Tiêu đề', { exact: true }).fill(leaveTitle);
    await leaveForm.getByLabel('Từ ngày').fill(tomorrow);
    await leaveForm.getByLabel('Đến ngày').fill(tomorrow);
    await leaveForm.getByLabel('Lý do', { exact: true }).fill('Kiểm tra liên thông đơn nghỉ và dạy thay');
    await button(leaveForm, 'Gửi đơn').click();
    await teacherPage.getByText(leaveTitle + ' · submitted', { exact: true }).waitFor();
    await review.goto(new URL('/management/approvals', base).href);
    const leaveQueue = review.getByRole('region', { name: 'Đơn nghỉ giáo viên', exact: true });
    await button(leaveQueue.locator('li').filter({ hasText: leaveTitle }), 'Xử lý đơn nghỉ').click();
    const leaveDecision = review.waitForResponse(response => new URL(response.url()).pathname.startsWith('/api/academic/teacher-leave/')
      && response.request().method() === 'POST');
    await button(leaveQueue, 'Duyệt đơn').click();
    assert.equal((await leaveDecision).status(), 200);
    await academic.reload();
    await substitute.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    const affected = substitute.getByRole('region', { name: 'Ca cần dạy thay' });
    await button(affected.locator('li').filter({ hasText: secondClass }), 'Bố trí dạy thay').click();
    await substitute.getByText(`Yêu cầu nguồn: ${leaveTitle}`, { exact: false }).waitFor();
    await button(substitute, 'Tìm giáo viên rảnh').click();
    await select(substitute, 'Giáo viên thay').selectOption({ label: 'Giáo viên Dạy thay' });
    await button(substitute, 'Lưu phương án nháp').click();
    await button(substitute, 'Gửi duyệt').click();
    await substitute.getByText('Đã gửi duyệt.').waitFor();
    await review.goto(new URL('/management/adjustments', base).href);
    await review.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    await button(review, 'Duyệt và cập nhật lịch').click();
    await review.getByText('Đã duyệt và cập nhật lịch.').waitFor();

    await button(academic, 'Lịch kiểm tra').click();
    const exams = academic.getByRole('region', { name: 'Lịch kiểm tra' });
    await select(exams, 'Học kỳ kiểm tra').selectOption(semesterId);
    await button(exams, 'Thêm ca kiểm tra').click();
    await select(exams, 'Lớp kiểm tra').selectOption({ label: `${secondClass} · ${secondClass}` });
    await select(exams, 'Môn kiểm tra').selectOption({ label: `${subject} · ${subjectName}` });
    await select(exams, 'Phòng kiểm tra').selectOption({ label: 'P101' });
    await exams.getByLabel('Bắt đầu theo giờ thiết bị').fill(tomorrow + 'T09:00');
    await exams.getByLabel('Kết thúc theo giờ thiết bị').fill(tomorrow + 'T10:00');
    await exams.getByLabel('GVDEMO2 · Giáo viên Dạy thay', { exact: true }).check();
    const examSaved = academic.waitForResponse(response => new URL(response.url()).pathname === '/api/academic/exams'
      && response.request().method() === 'POST');
    await button(exams, 'Lưu lịch kiểm tra').click();
    const examResult = await examSaved;
    assert.equal(examResult.status(), 201, await examResult.text());
    await button(exams, 'Công bố').click();
    await exams.getByText('Đã công bố ca kiểm tra.').waitFor();

    const exceptions = await academic.evaluate(async ({ day, roomId }) => {
      const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') };
      const request = async (path, input) => {
        const response = await fetch('/api/academic/schedule-exceptions' + path, {
          method: 'POST', headers, body: JSON.stringify({ onDate: day, reason: 'Kiểm tra khóa phòng', ...input }),
        });
        return { status: response.status, data: await response.json() };
      };
      const blocked = await request('/preview', { roomId, startsAt: '09:00:00', endsAt: '10:00:00' });
      const adjacent = await request('', { roomId, startsAt: '10:00:00', endsAt: '10:30:00' });
      const holiday = await request('', {});
      return { blocked, adjacent, holiday };
    }, { day: tomorrow, roomId: options.rooms.find(item => item.code === 'P101').id });
    assert.equal(exceptions.blocked.status, 200);
    assert.equal(exceptions.blocked.data.blocked, true, JSON.stringify(exceptions.blocked));
    assert.equal(exceptions.adjacent.status, 200, JSON.stringify(exceptions.adjacent));
    assert.equal(exceptions.holiday.status, 409, JSON.stringify(exceptions.holiday));
    console.log('Ngoại lệ lịch chặn ca công bố và cho phép hai khoảng giờ tiếp giáp.');

    page = studentPage;
    await studentPage.reload();
    await study.getByRole('cell', { name: 'Dạy thay', exact: true }).waitFor();
    await study.getByRole('cell', { name: 'Kiểm tra', exact: true }).waitFor();
    assert.equal(await study.getByRole('cell', { name: subjectName, exact: true }).count(), 2);
    console.log('Portal học sinh hiển thị tiết dạy thay và ca kiểm tra đã công bố.');
  } catch (error) {
    console.error(error.message);
    if (page) console.error('Trang lỗi: ' + new URL(page.url()).pathname);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

void run();
