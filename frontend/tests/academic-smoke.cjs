const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

const base = process.env.SOMS_DEMO_URL ?? 'http://localhost:5173';
const password = process.env.SOMS_ACADEMIC_DEMO_PASSWORD;
const executablePath = process.env.SOMS_CHROME_BIN;
if (!password || !executablePath) throw new Error('Set SOMS_ACADEMIC_DEMO_PASSWORD and SOMS_CHROME_BIN for the isolated demo.');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');

const semesterId = '60760000-0000-0000-0000-000000000021';
const demoSchoolId = '60760000-0000-0000-0000-000000000001';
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
const schoolDate = `${today.year}-${today.month}-${today.day}`;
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


async function checkAcademicAccess(browser, academic) {
  const schoolId = '60760000-0000-0000-0000-000000000001';
  const otherSchool = '60760000-0000-0000-0000-000000000002';
  const year = '60760000-0000-0000-0000-000000000020';
  const term = '60760000-0000-0000-0000-000000000022';
  const sampleClass = '60760000-0000-0000-0000-000000000061';
  const sampleStudent = '60760000-0000-0000-0000-000000000062';
  const sampleSubject = '60760000-0000-0000-0000-000000000063';
  const grade = '60760000-0000-0000-0000-000000000030';
  const nav = academic.getByRole('navigation', { name: 'Điều hướng Giáo vụ' });
  const teacher = await login(browser, 'giaovien@tv2-demo.invalid');
  const claims = async page => ({ Authorization: 'Bearer ' + await page.evaluate(() => localStorage.getItem('soms_access_token')) });
  const authorized = await claims(academic);
  const forbidden = await claims(teacher);

  async function request(path, expected, headers = authorized, method = 'GET', data) {
    const endpoint = new URL('/api/academic/' + path, base);
    if (!endpoint.searchParams.has('schoolId')) endpoint.searchParams.set('schoolId', schoolId);
    const response = await academic.request.fetch(endpoint.href, { method, headers, data });
    assert.equal(response.status(), expected, `${method} ${endpoint.pathname}`);
    return response;
  }

  const scoped = `dashboard?academicYearId=${year}&semesterId=${term}&classId=${sampleClass}`;
  const dashboard = await (await request(scoped, 200)).json();
  assert.equal(dashboard.classes, 1);
  assert.equal(dashboard.students, 0);
  await request('dashboard?classId=invalid', 400);
  await request(`${scoped}&schoolId=${otherSchool}`, 403);

  const reads = [
    ['dash', scoped, 'Tổng quan Giáo vụ'],
    ['students', `students/${sampleStudent}`, 'Học sinh'],
    ['classes', `classes/${sampleClass}`, 'Lớp học'],
    ['subjects', `subjects/${sampleSubject}`, 'Môn học'],
    ['exams', `exams/options?semesterId=${term}`, 'Lịch kiểm tra'],
  ];
  for (const [route, endpoint, title] of reads) {
    await request(endpoint, 200);
    await request(endpoint, 403, forbidden);
    await request(endpoint, 401, {});
    await teacher.goto(new URL('/academic/' + (route === 'dash' ? 'dashboard' : route), base).href);
    await select(teacher, 'Phân công').waitFor();
    assert.equal(await teacher.getByRole('navigation', { name: 'Điều hướng Giáo vụ' }).count(), 0, title);
  }

  const exam = { semesterId: term, classId: sampleClass, subjectId: sampleSubject,
    startsAt: tomorrow + 'T10:00:00+07:00', endsAt: tomorrow + 'T09:00:00+07:00' };
  const writes = [
    ['students', 'POST', { studentCode: '', fullName: 'Hồ sơ thử' }, { studentCode: 'ACCESS-DENIED', fullName: 'Hồ sơ thử' }],
    ['grade-levels', 'POST', { gradeNumber: 99 }, { gradeNumber: 6 }],
    ['classes', 'POST', { code: 'ACCESS-DENIED', name: 'Lớp thử', gradeLevelId: grade, academicYearId: year, capacity: 0 },
      { code: 'ACCESS-DENIED', name: 'Lớp thử', gradeLevelId: grade, academicYearId: year, capacity: 10 }],
    ['subjects', 'POST', { code: '', name: 'Môn thử' }, { code: 'ACCESS-DENIED', name: 'Môn thử' }],
    [`classes/${sampleClass}/subjects`, 'PUT', { semesterId: term, subjects: [{ subjectId: sampleSubject, weeklyPeriods: 0 }] },
      { semesterId: term, subjects: [{ subjectId: sampleSubject, weeklyPeriods: 1 }] }],
    ['exams', 'POST', exam, { ...exam, endsAt: tomorrow + 'T11:00:00+07:00' }],
  ];
  for (const [path, method, invalid, forbiddenInput] of writes) {
    await request(path, 400, authorized, method, invalid);
    await request(path, 403, forbidden, method, forbiddenInput);
  }

  await select(academic, 'Học kỳ').selectOption(term);
  const classSelection = select(academic, /^Lớp/);
  const selectedClassResponse = academic.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === '/api/academic/dashboard' && url.searchParams.get('classId') === sampleClass
      && url.searchParams.get('semesterId') === term;
  });
  await classSelection.selectOption(sampleClass);
  assert.equal((await (await selectedClassResponse).json()).classes, 1);
  await academic.getByText('Lớp đang hoạt động', { exact: true }).waitFor();

  await button(nav, 'Học sinh').click();
  await button(academic, 'Thêm học sinh').click();
  assert.equal(await academic.getByLabel('Mã học sinh', { exact: true }).evaluate(input => input.validity.valueMissing), true);

  await button(nav, 'Lớp học').click();
  await button(academic, 'Tạo lớp').click();
  const capacity = academic.getByLabel('Sức chứa', { exact: true });
  await capacity.fill('0');
  assert.equal(await capacity.evaluate(input => input.validity.rangeUnderflow), true);
  await button(academic, 'Hủy').click();
  await button(row(academic, 'TV2-SEED'), 'Phân công').click();
  const assignment = academic.getByRole('region', { name: 'Phân công lớp TV2-SEED' });
  await select(assignment, 'Học kỳ').selectOption(term);
  const periods = assignment.getByLabel(/TV2-MON-MAU/);
  await periods.fill('0');
  assert.equal(await periods.evaluate(input => !input.validity.valid), true);

  await button(nav, 'Môn học').click();
  await button(academic, 'Thêm môn học').click();
  assert.equal(await academic.getByLabel('Mã môn', { exact: true }).evaluate(input => input.validity.valueMissing), true);

  await button(nav, 'Lịch kiểm tra').click();
  const exams = academic.getByRole('region', { name: 'Lịch kiểm tra' });
  await select(exams, 'Học kỳ kiểm tra').selectOption(term);
  await button(exams, 'Thêm ca kiểm tra').waitFor();
  await select(exams, 'Học kỳ kiểm tra').selectOption(term);
  await button(exams, 'Thêm ca kiểm tra').click();
  await select(exams, 'Lớp kiểm tra').selectOption(sampleClass);
  await select(exams, 'Môn kiểm tra').selectOption(sampleSubject);
  await exams.getByLabel('Bắt đầu theo giờ thiết bị').fill(tomorrow + 'T10:00');
  await exams.getByLabel('Kết thúc theo giờ thiết bị').fill(tomorrow + 'T09:00');
  await button(exams, 'Lưu lịch kiểm tra').click();
  await exams.getByRole('alert').getByText(/kết thúc sau giờ bắt đầu/).waitFor();
  await teacher.close();

  await button(nav, 'Tổng quan').click();
  console.log('5 nhóm Giáo vụ: đọc hợp lệ, dữ liệu sai và kiểm tra quyền UI/API đều đạt.');
}

async function run() {
  const browser = await chromium.launch({ executablePath, headless: true });
  let page;
  try {
    page = await login(browser, 'giaovu@tv2-demo.invalid');
    const academic = page;
    await checkAcademicAccess(browser, academic);
    if (process.env.SOMS_ACADEMIC_ACCESS_ONLY === '1') return;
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
    await assignments.getByLabel(`${subject} · ${subjectName} (tiết/tuần)`).fill('2');
    await button(assignments, 'Lưu chương trình').click();
    await assignments.getByText('Đã lưu chương trình.').waitFor();
    await button(assignments, 'Thêm phân công').click();
    const assignmentForm = assignments.locator('form').filter({ hasText: 'Lưu phân công' });
    await select(assignmentForm, 'Môn học').selectOption({ label: subjectName });
    await select(assignmentForm, 'Giáo viên').selectOption({ label: 'GVDEMO1 · Giáo viên Demo' });
    await assignmentForm.getByLabel('Số tiết mỗi tuần').fill('2');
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
    const assigned = options.assignments.find(item => item.classCode === secondClass && item.subjectName === subjectName);
    assert.ok(assigned, 'Thiếu phân công hoạt động đúng học kỳ');
    assert.ok(options.rooms.some(item => item.code === 'P101'), 'Thiếu phòng khả dụng P101');
    assert.ok(options.periods.length > 0, 'Thiếu định nghĩa tiết học');
    const draftResponse = academic.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/academic/timetables' && response.request().method() === 'POST');
    await button(academic, 'Tạo bản nháp').click();
    const draft = await draftResponse;
    assert.ok(draft.ok(), 'Tạo nháp thất bại: HTTP ' + draft.status());
    const { version: { id: versionId } } = await draft.json();
    await academic.getByText('Đã tạo bản nháp.').waitFor();
    for (const date of [schoolDate, tomorrow]) {
      await button(academic, 'Thêm ô lịch').click();
      const form = academic.locator('form').filter({ hasText: 'Lưu ô lịch' });
      await select(form, 'Phân công').selectOption({ label: `${secondClass} · ${subjectName} · Giáo viên Demo` });
      await select(form, 'Ngày trong tuần').selectOption(weekday(date));
      await select(form, 'Tiết').selectOption(date === schoolDate
        ? '60760000-0000-0000-0000-000000000052' : '60760000-0000-0000-0000-000000000051');
      await select(form, 'Phòng').selectOption({ label: 'P101' });
      await button(form, 'Lưu ô lịch').click();
      await academic.getByText('Đã lưu ô lịch.').waitFor();
    }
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
    await study.getByRole('cell', { name: subjectName, exact: true }).first().waitFor();

    page = academic;
    await button(academic, 'Tổng quan').click();
    await button(academic, 'Dạy thay và đổi tiết').click();
    const substitute = academic.getByRole('region', { name: 'Yêu cầu lịch' });
    await substitute.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    const teacherPage = await login(browser, 'giaovien@tv2-demo.invalid');
    page = teacherPage;
    await select(teacherPage, 'Phân công').selectOption(assigned.id);
    const assessmentName = `Kiểm tra ${code}`;
    await teacherPage.getByLabel('Tên cột điểm').fill(assessmentName);
    await teacherPage.getByLabel('Ngày đánh giá').fill(schoolDate);
    await button(teacherPage, 'Tạo cột điểm').click();
    const assessment = teacherPage.locator('details').filter({ hasText: assessmentName });
    await assessment.locator('summary').click();
    await assessment.getByLabel(studentName).fill('8');
    const gradeSaved = teacherPage.waitForResponse(response => response.request().method() === 'PUT' &&
      new URL(response.url()).pathname.includes('/grades/'));
    await button(assessment, 'Lưu điểm').click();
    assert.ok((await gradeSaved).ok(), 'Giáo viên không lưu được điểm');

    const todaySlot = select(teacherPage, 'Tiết học');
    const todayLabel = weekday(schoolDate) === '7' ? 'Chủ nhật' : `Thứ ${Number(weekday(schoolDate)) + 1}`;
    const todayOption = todaySlot.locator('option').filter({ hasText: todayLabel + ' · Tiết 2 ·' });
    await todaySlot.selectOption(await todayOption.getAttribute('value'));
    await teacherPage.getByLabel('Ngày điểm danh').fill(schoolDate);
    const attendanceForm = teacherPage.locator('form').filter({ has: button(teacherPage, 'Chốt điểm danh') });
    await attendanceForm.getByLabel(studentName).selectOption('present');
    await button(attendanceForm, 'Chốt điểm danh').click();
    await teacherPage.getByText('Buổi điểm danh đã chốt.').waitFor();
    const progress = await login(browser, 'giaovu@tv2-demo.invalid');
    page = progress;
    await select(progress, /^Học kỳ/).selectOption(semesterId);
    await select(progress, /^Lớp/).selectOption(assigned.classId);
    await progress.getByText('Ca đã chốt điểm danh', { exact: true }).locator('xpath=following-sibling::dd[1]').filter({ hasText: /^1 \/ 1$/ }).waitFor();
    await progress.getByText('Lượt điểm đã nhập', { exact: true }).locator('xpath=following-sibling::dd[1]').filter({ hasText: /^1 \/ 1$/ }).waitFor();
    console.log('Giáo viên chốt điểm danh, nhập điểm và dashboard Giáo vụ đối chiếu được cả hai chỉ số.');
    page = teacherPage;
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
    await teacherPage.reload();
    await teacherPage.getByRole('heading', { name: 'Lịch học đã được điều chỉnh', exact: true }).waitFor();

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
    await studentPage.goto(new URL('/student/exams', base).href);
    await study.getByRole('heading', { name: 'Lịch kiểm tra công bố', exact: true }).waitFor();
    await study.getByRole('cell', { name: subjectName, exact: true }).waitFor();
    assert.equal(await study.getByRole('cell', { name: 'Dạy thay', exact: true }).count(), 0);
    console.log('Portal học sinh hiển thị tiết dạy thay và ca kiểm tra đã công bố.');

    page = academic;
    await academic.goto(new URL('/academic/reports?schoolId=' + demoSchoolId, base).href);
    await academic.getByLabel('Từ ngày').fill(tomorrow);
    await academic.getByLabel('Đến ngày').fill(tomorrow);
    await academic.locator('select[name="semesterId"]').selectOption(semesterId);
    const classFilter = academic.locator('select[name="classId"]');
    const appliedClass = assigned.classId;
    await classFilter.selectOption(appliedClass);
    await button(academic, 'Xem báo cáo').click();
    await button(academic, 'Lịch giảng dạy').click();
    await row(academic, secondClass).waitFor();
    await classFilter.selectOption({ label: `${firstClass} · ${firstClass}` });
    const exported = academic.waitForResponse(response => {
      const url = new URL(response.url());
      return url.pathname === '/api/academic/reports/schedule' && url.searchParams.get('csv') === 'true';
    });
    await button(academic, 'Xuất lịch CSV').click();
    const csvResponse = await exported;
    assert.equal(csvResponse.status(), 200);
    assert.equal(new URL(csvResponse.url()).searchParams.get('classId'), appliedClass);
    const csv = await csvResponse.text();
    assert.ok(csv.includes(secondClass));
    assert.ok(!csv.includes(firstClass));
    console.log('CSV lịch giảng dạy giữ bộ lọc đã chạy sau khi đổi lớp trên biểu mẫu.');

    await academic.goto(new URL('/academic/classes', base).href);
    const classSearch = academic.getByLabel('Tìm theo mã hoặc tên lớp');
    await classSearch.fill(secondClass);
    await button(academic, 'Tìm').click();
    await row(academic, secondClass).waitFor();
    await classSearch.fill(firstClass);
    const classesExport = academic.waitForResponse(response => new URL(response.url()).pathname === '/api/academic/classes/export');
    await button(academic, 'Xuất danh sách lớp CSV').click();
    const classesResponse = await classesExport;
    assert.equal(classesResponse.status(), 200);
    assert.equal(new URL(classesResponse.url()).searchParams.get('search'), secondClass);
    const classesCsv = await classesResponse.text();
    assert.ok(classesCsv.includes(secondClass));
    assert.ok(!classesCsv.includes(firstClass));
    console.log('CSV danh sách lớp giữ từ khóa đã áp dụng khi ô tìm kiếm được sửa.');
  } catch (error) {
    console.error(error.message);
    if (page) console.error('Trang lỗi: ' + new URL(page.url()).pathname);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

void run();
