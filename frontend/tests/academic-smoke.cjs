const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { mkdir, writeFile, unlink } = require('node:fs/promises');
const { resolve } = require('node:path');

const base = process.env.SOMS_DEMO_URL ?? 'http://localhost:5173';
const password = process.env.SOMS_ACADEMIC_DEMO_PASSWORD;
const executablePath = process.env.SOMS_CHROME_BIN;
if (!password || !executablePath) throw new Error('Set SOMS_ACADEMIC_DEMO_PASSWORD and SOMS_CHROME_BIN for the isolated demo.');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');
const { Client } = require(process.env.SOMS_PG_MODULE ?? 'pg');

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
const tomorrow = new Date(Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day) + 1))
  .toISOString().slice(0, 10);
const attendanceDay = `${today.year}-${today.month}-${today.day}`;
const attendanceNote = 'Điểm danh smoke ' + code;

function button(scope, name) {
  return scope.getByRole('button', { name, exact: true });
}
function row(scope, name) {
  return scope.getByRole('row').filter({ has: scope.getByRole('rowheader', { name, exact: true }) });
}
function select(scope, label) {
  return scope.locator('label').filter({ hasText: label }).locator('select');
}
async function showScheduleForDay(schedule, date) {
  const school = schedule.locator('select').first();
  await school.locator('option', { hasText: 'Trường Giáo vụ Demo' }).waitFor({ state: 'attached' });
  if (await school.isEnabled()) await school.selectOption({ label: 'Trường Giáo vụ Demo' });
  const dates = schedule.locator('input[type="date"]');
  await dates.nth(0).fill(date);
  await dates.nth(1).fill(date);
  const loaded = schedule.page().waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === '/api/academic/schedule'
      && url.searchParams.get('from') === date && url.searchParams.get('to') === date;
  });
  await button(schedule, 'Xem lịch').click();
  assert.equal((await loaded).status(), 200);
}
async function login(browser, email) {
  const page = await browser.newPage({ timezoneId: 'Asia/Ho_Chi_Minh' });
  page.setDefaultTimeout(25000);
  page.on('pageerror', error => console.error('Lỗi trình duyệt:', error.message));
  page.on('requestfailed', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/academic/schedule') && request.failure()?.errorText !== 'net::ERR_ABORTED')
      console.error('Không gửi được yêu cầu lịch:', path, request.failure()?.errorText);
  });
  await page.goto(new URL('/login', base).href);
  await page.getByPlaceholder('Nhập email hoặc mã tài khoản').fill(email);
  await page.getByPlaceholder('Nhập mật khẩu').fill(password);
  await button(page.locator('form'), 'Đăng nhập').click();
  await page.waitForURL(url => url.pathname.endsWith('/dashboard'));
  return page;
}

async function withAcademicFixture(action) {
  const host = process.env.PGHOST ?? '127.0.0.1';
  assert.ok(['127.0.0.1', 'localhost'].includes(host), 'Fixture phụ huynh phải chạy trên loopback.');
  const db = new Client({ host, database: 'academic_m0_test' });
  await db.connect();
  try {
    return await action(db);
  } finally {
    await db.end();
  }
}

// Run last on a disposable Academic fixture. The column remains locked for inspection.
async function verifyLockedGrade(browser, columnName) {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
  const column = await withAcademicFixture(async db => {
    const result = await db.query(`
      SELECT a.id, a.teaching_assignment_id, g.student_id, ta.class_id
      FROM assessments a JOIN grades g ON a.id = g.assessment_id
      JOIN teaching_assignments ta ON ta.id = a.teaching_assignment_id
      JOIN classes c ON c.id = ta.class_id
      WHERE a.name = $1 AND c.code = $2 AND c.school_id = $3 AND g.score = 8.5`,
      [columnName, secondClass, demoSchoolId]);
    assert.equal(result.rowCount, 1);
    await db.query("UPDATE assessments SET status = 'locked' WHERE id = $1", [result.rows[0].id]);
    return result.rows[0];
  });
  const teacher = await login(browser, 'giaovien@tv2-demo.invalid');
  const principal = await login(browser, 'bgh@tv2-demo.invalid');
  const headers = { Authorization: 'Bearer ' + await principal.evaluate(() => localStorage.getItem('soms_access_token')) };
  const failures = [];
  async function checkPortal(role, path, verify) {
    const page = await login(browser, role + '@tv2-demo.invalid');
    try {
      const token = await page.evaluate(() => localStorage.getItem('soms_access_token'));
      const response = await page.request.get(new URL('/api/' + path, base).href, {
        headers: { Authorization: 'Bearer ' + token },
      });
      assert.equal(response.status(), 200);
      verify(await response.json());
    } catch (error) {
      failures.push(role + ' ' + path + ' ' + error.message);
    } finally {
      await page.close();
    }
  }
  const range = new URLSearchParams({ schoolId: demoSchoolId, classId: column.class_id, from: attendanceDay, to: attendanceDay });
  await checkPortal('giaovu', 'academic/reports/progress?' + range, body => {
    const progress = body.grades.find(item => item.id === column.id);
    assert.deepEqual([progress.entered, progress.expected], [1, 1]);
  });
  await checkPortal('hocsinh', 'student/grades', body => {
    assert.equal(body.className, secondClass);
    assert.ok(body.subjects.some(item => item.subjectName === subjectName));
  });
  for (const query of ['', '?semester=hk1']) {
    await checkPortal('phuhuynh', 'parent/children/' + column.student_id + '/grades' + query, body => {
      assert.ok(body.subjects.some(item => item.subjectName === subjectName));
    });
  }
  for (const decision of ['rejected', 'approved']) {
    await teacher.reload();
    await teacher.getByRole('navigation').getByRole('button', { name: 'Sổ điểm', exact: true }).click();
    await teacher.getByLabel('Phân công', { exact: true }).selectOption(column.teaching_assignment_id);
    const form = teacher.locator('details').filter({ hasText: columnName });
    await form.locator('summary').click();
    for (const width of [1440, 768, 390]) {
      await teacher.setViewportSize({ width, height: 900 });
      assert.ok(await teacher.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    const score = form.locator('input[name="score"]');
    assert.equal(Number(await score.inputValue()), 8.5);
    await score.fill('9');
    await form.getByLabel('Lý do sửa điểm').fill('Đối chiếu bài thi ' + decision);
    const submitted = teacher.waitForResponse(r => r.url().endsWith('/requests/grade-change') && r.request().method() === 'POST');
    await button(form, 'Gửi yêu cầu sửa điểm').click();
    const response = await submitted;
    assert.equal(response.status(), 201);
    const { id } = await response.json();
    const url = new URL('/api/approvals/' + id, base).href;
    assert.equal((await principal.request.get(url, { headers })).status(), 200);
    const result = await principal.request.post(url + '/decision', { headers, data: { decision, note: 'TV3 test' } });
    assert.equal(result.status(), 200);
    const saved = await withAcademicFixture(db => db.query(`
      SELECT w.status, g.score, (SELECT count(*) FROM approval_steps WHERE request_id = w.id) AS steps
      FROM workflow_requests w JOIN grades g ON g.student_id = w.student_id
      WHERE w.id = $1 AND w.request_type = 'grade_change' AND g.assessment_id = $2`, [id, column.id]));
    assert.equal(saved.rowCount, 1);
    const row = saved.rows[0];
    console.log('TV3 #40', decision, result.status(), row);
    assert.equal(row.status, decision);
    assert.equal(Number(row.steps), 1);
    const repeated = await principal.request.post(url + '/decision', { headers, data: { decision, note: 'TV3 repeat' } });
    assert.equal(repeated.status(), 409);
    const audit = await withAcademicFixture(db => db.query(
      'SELECT note FROM workflow_events WHERE request_id = $1 AND event_type = $2', [id, decision]));
    assert.equal(audit.rowCount, 1);
    assert.match(audit.rows[0].note, /"originalScore":\s*8\.5/);
    assert.match(audit.rows[0].note, /"proposedScore":\s*9/);
    const expected = decision === 'approved' ? 9 : 8.5;
    if (Number(row.score) !== expected) failures.push(decision + ' expected ' + expected + ', got ' + row.score);
  }
  assert.equal(failures.length, 0, failures.join('\n'));
}

async function linkAttendanceGuardian() {
  await withAcademicFixture(async db => {
    const guardianId = '60760000-0000-0000-0000-000000000061';
    const parentId = '60760000-0000-0000-0000-000000000015';
    await db.query(`
      INSERT INTO public.guardians (id, school_id, user_id, full_name)
      SELECT $1, school_id, $2, 'Phụ huynh Demo' FROM public.students WHERE user_id = $3
      ON CONFLICT (id) DO NOTHING`, [guardianId, parentId, linkedAccountId]);
    const link = await db.query(`
      INSERT INTO public.student_guardians (student_id, guardian_id, relationship, can_view_academics, is_primary, verified_at)
      SELECT id, $1, 'guardian', true, true, now() FROM public.students WHERE user_id = $2
      ON CONFLICT (student_id, guardian_id) DO UPDATE SET can_view_academics = true, verified_at = now()`,
      [guardianId, linkedAccountId]);
    assert.equal(link.rowCount, 1, 'Liên kết phụ huynh với học sinh demo');
  });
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

    const departmentHead = await login(browser, 'totruong@tv2-demo.invalid');
    await departmentHead.getByLabel('Tổ chuyên môn', { exact: true }).selectOption({ label: 'Tổ chuyên môn Demo' });
    await departmentHead.getByRole('navigation').getByRole('button', { name: 'Đề xuất phân công', exact: true }).click();
    await departmentHead.getByLabel('Phân công hiện tại', { exact: true })
      .selectOption({ label: `Giáo viên Demo · ${secondClass} · ${subjectName} · 2 tiết/tuần` });
    await departmentHead.getByLabel('Giáo viên đề xuất', { exact: true }).selectOption({ label: 'Chủ nhiệm Demo' });
    await departmentHead.getByLabel('Số tiết/tuần', { exact: true }).fill('3');
    const proposalReason = 'Điều chỉnh định mức ' + code;
    await departmentHead.getByLabel('Lý do điều chỉnh', { exact: true }).fill(proposalReason);
    await button(departmentHead, 'Gửi Giáo vụ').click();
    const proposalTitle = `Đề xuất phân công giảng dạy: ${secondClass} · ${subjectName}`;
    await departmentHead.getByText(proposalTitle + ' · Chủ nhiệm Demo · submitted', { exact: true }).waitFor();
    const denied = await departmentHead.evaluate(async () => {
      const response = await fetch('/api/academic/teaching-assignment-proposals', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      return response.status;
    });
    assert.equal(denied, 403);
    await departmentHead.close();
    await academic.reload();
    const inbox = academic.getByRole('region', { name: 'Đề xuất phân công chờ Giáo vụ' });
    const proposal = inbox.getByRole('listitem').filter({ hasText: proposalTitle });
    await proposal.getByText('Chủ nhiệm Demo · 3 tiết/tuần', { exact: true }).waitFor();
    await proposal.getByText(proposalReason, { exact: true }).waitFor();
    const foreignSchool = await academic.evaluate(async () => {
      const response = await fetch('/api/academic/teaching-assignment-proposals?schoolId=ffffffff-ffff-ffff-ffff-ffffffffffff', {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      return response.status;
    });
    assert.equal(foreignSchool, 403);
    console.log('Đề xuất của tổ trưởng hiện trong hộp tiếp nhận Giáo vụ đúng quyền.');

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
    await button(academic, 'Thêm ô lịch').click();
    const form = academic.locator('form').filter({ hasText: 'Lưu ô lịch' });
    await select(form, 'Phân công').selectOption({ label: `${secondClass} · ${subjectName} · Giáo viên Demo` });
    await select(form, 'Ngày trong tuần').selectOption(weekday(tomorrow));
    await select(form, 'Tiết').selectOption('60760000-0000-0000-0000-000000000051');
    await select(form, 'Phòng').selectOption({ label: 'P101' });
    await button(form, 'Lưu ô lịch').click();
    await academic.getByText('Đã lưu ô lịch.').waitFor();
    await button(academic, 'Thêm ô lịch').click();
    await select(form, 'Phân công').selectOption({ label: `${secondClass} · ${subjectName} · Giáo viên Demo` });
    await select(form, 'Ngày trong tuần').selectOption(weekday(attendanceDay));
    await select(form, 'Tiết').selectOption('60760000-0000-0000-0000-000000000052');
    await select(form, 'Phòng').selectOption({ label: 'P101' });
    await button(form, 'Lưu ô lịch').click();
    await academic.getByText('Đã lưu ô lịch.').waitFor();
    await button(academic, 'Gửi duyệt').click();
    await academic.getByText('Đã gửi duyệt.').waitFor();

    page = review;
    await review.goto(new URL('/management/approvals', base).href);
    const timetableQueue = review.getByRole('region', { name: 'Thời khóa biểu chờ phê duyệt' });
    await button(timetableQueue, /^Xét duyệt (?:TKB|thời khóa biểu)$/).click();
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

    page = await login(browser, 'giaovien@tv2-demo.invalid');
    const assignmentLabel = secondClass + ' · ' + subjectName;
    await page.getByLabel('Phân công', { exact: true }).selectOption({ label: assignmentLabel });
    await page.getByRole('navigation').getByRole('button', { name: 'Sổ điểm', exact: true }).click();
    await page.getByLabel('Tên cột điểm', { exact: true }).fill('Kiểm tra smoke ' + code);
    await button(page, 'Tạo cột điểm').click();
    const assessment = page.locator('details').filter({ hasText: 'Kiểm tra smoke ' + code });
    await assessment.locator('summary').click();
    const score = assessment.locator('input[name="score"]');
    await score.fill('7');
    const saved = page.waitForResponse(response =>
      response.request().method() === 'PUT' && response.url().includes('/grades/'));
    await button(assessment, 'Lưu điểm').click();
    assert.equal((await saved).status(), 204);
    await page.reload();
    await page.getByLabel('Phân công', { exact: true }).selectOption({ label: assignmentLabel });
    await assessment.locator('summary').click();
    assert.equal(await score.inputValue(), '7');
    await score.fill('8.5');
    const updated = page.waitForResponse(response =>
      response.request().method() === 'PUT' && response.url().includes('/grades/'));
    await button(assessment, 'Lưu điểm').click();
    assert.equal((await updated).status(), 204);
    await page.reload();
    await page.getByLabel('Phân công', { exact: true }).selectOption({ label: assignmentLabel });
    await assessment.locator('summary').click();
    assert.equal(await score.inputValue(), '8.5');
    const attendance = await page.evaluate(async ({ label, date, weekday, note }) => {
      const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') };
      const fetchJson = async path => {
        const response = await fetch(path, { headers });
        if (!response.ok) throw new Error(`GET ${path} trả ${response.status}`);
        return response.json();
      };
      const assignments = await fetchJson('/api/teacher/assignments');
      const assignment = assignments.find(row => row.className + ' · ' + row.subjectName === label);
      const root = '/api/teacher/assignments/' + assignment.id + '/attendance';
      const slots = await fetchJson('/api/teacher/assignments/' + assignment.id + '/schedule');
      const slot = slots.find(row => row.weekday === Number(weekday));
      const roster = await fetchJson(root + '/roster/' + date);
      const path = root + '/' + slot.id + '/' + date;
      const marks = roster.map(row => ({ studentId: row.id, status: 'late', note }));
      const response = await fetch(path, { method: 'PUT', headers, body: JSON.stringify({ finalize: true, marks }) });
      return { status: response.status, body: await response.text() };
    }, { label: assignmentLabel, date: attendanceDay, weekday: weekday(attendanceDay), note: attendanceNote });
    assert.equal(attendance.status, 200, JSON.stringify(attendance.body));
    await linkAttendanceGuardian();
    await page.getByRole('navigation').getByRole('button', { name: 'Chủ nhiệm', exact: true }).click();
    await page.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
    await page.getByLabel('Lớp chủ nhiệm', { exact: true }).selectOption({ label: secondClass });
    const homeroomRoster = page.getByRole('table', { name: 'Hồ sơ lớp chủ nhiệm' });
    await homeroomRoster.getByRole('rowheader', { name: studentName, exact: true }).waitFor();
    await homeroomRoster.getByRole('cell', { name: student, exact: true }).waitFor();
    await homeroomRoster.getByRole('cell', { name: 'Đang học', exact: true }).waitFor();
    await page.getByLabel('Học sinh nhận xét').selectOption({ label: studentName });
    await page.getByLabel('Loại nhận xét').selectOption('support');
    const supportNote = 'Theo dõi học sinh ' + code;
    await page.getByLabel('Nội dung nhận xét').fill(supportNote);
    await button(page, 'Lưu nhận xét nội bộ').click();
    await page.getByRole('region', { name: 'Học sinh cần theo dõi' })
      .getByText(studentName + ' · ' + supportNote, { exact: true }).waitFor();
    const noticeTitle = 'Thông báo chủ nhiệm ' + code;
    await page.getByLabel('Tiêu đề thông báo phụ huynh').fill(noticeTitle);
    await page.getByLabel('Nội dung thông báo phụ huynh').fill('Trao đổi về tình hình học tập.');
    const delivery = page.waitForResponse(response =>
      response.request().method() === 'POST' && /\/homeroom\/[^/]+\/notifications$/.test(new URL(response.url()).pathname));
    await button(page, 'Gửi thông báo').click();
    const delivered = await delivery;
    assert.equal(delivered.status(), 200);
    assert.equal((await delivered.json()).recipients, 1);
    await select(page, 'Học kỳ').selectOption(semesterId);
    await page.getByText(studentName + ' · Học kỳ I Demo · ' + subjectName + ' · 8.5/10', { exact: true }).waitFor();
    await select(page, 'Học kỳ').selectOption('60760000-0000-0000-0000-000000000022');
    await page.getByRole('heading', { name: 'Kết quả học tập theo môn', exact: true }).waitFor();
    assert.equal(await page.getByText(studentName + ' · Học kỳ I Demo · ' + subjectName + ' · 8.5/10', { exact: true }).count(), 0);
    await page.close();
    console.log('Giáo viên lưu điểm; GVCN đọc hồ sơ và đối chiếu kết quả theo học kỳ.');

    page = await login(browser, 'phuhuynh@tv2-demo.invalid');
    await page.goto(new URL('/parent/announcements', base).href);
    const notices = page.getByRole('region', { name: 'Thông báo của giáo viên chủ nhiệm' });
    const notice = notices.getByRole('article').filter({ has: page.getByRole('heading', { name: noticeTitle, exact: true }) });
    await notice.getByText('Trao đổi về tình hình học tập.', { exact: true }).waitFor();
    await button(notice, 'Xác nhận đã đọc').click();
    await notice.getByText('Đã đọc', { exact: true }).waitFor();
    await page.reload();
    await notice.getByText('Đã đọc', { exact: true }).waitFor();
    console.log('Thông báo GVCN đến phụ huynh xác minh và giữ xác nhận đã đọc sau khi tải lại.');
    await page.goto(new URL('/parent/attendance', base).href);
    await page.getByText(attendanceNote, { exact: true }).first().waitFor();
    const parentPage = page;
    await button(parentPage, 'Đơn xin nghỉ học').click();
    await button(parentPage, 'Tạo đơn xin nghỉ').click();
    const leaveReason = 'Minh chứng nghỉ học ' + code;
    const leaveReply = 'Đã xem minh chứng ' + code;
    const leaveFile = Buffer.from('%PDF-1.4\n% Fixture only\n');
    await parentPage.getByPlaceholder('Nêu rõ lý do cụ thể...').fill(leaveReason);
    await parentPage.locator('#leave-file-input').setInputFiles({
      name: 'fixture.pdf', mimeType: 'application/pdf', buffer: leaveFile,
    });
    const submittedLeave = parentPage.waitForResponse(response =>
      response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/parent/leave-requests');
    await button(parentPage, 'Gửi đơn cho GVCN').click();
    const leaveResult = await submittedLeave;
    assert.equal(leaveResult.status(), 201, await leaveResult.text());
    const { id: submittedLeaveId, studentId: leaveStudentId, attachmentUrl } = await leaveResult.json();
    assert.equal((await parentPage.request.get(new URL(attachmentUrl, base).href)).status(), 401);
    const deniedAudit = await parentPage.evaluate(async id => {
      const response = await fetch('/api/approvals/student-leave/' + id, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      return response.status;
    }, submittedLeaveId);
    assert.equal(deniedAudit, 403);

    const reviewingTeacher = await login(browser, 'giaovien@tv2-demo.invalid');
    await reviewingTeacher.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
    await reviewingTeacher.getByRole('navigation').getByRole('button', { name: 'Chủ nhiệm', exact: true }).click();
    await reviewingTeacher.getByLabel('Lớp chủ nhiệm', { exact: true }).selectOption({ label: secondClass });
    const pendingLeave = reviewingTeacher.getByRole('article').filter({ hasText: leaveReason });
    const evidence = reviewingTeacher.waitForResponse(response => new URL(response.url()).pathname.endsWith('/attachment'));
    await button(pendingLeave, 'Tải tệp minh chứng').click();
    const opened = await evidence;
    assert.equal(opened.status(), 200);
    assert.deepEqual(await opened.body(), leaveFile);
    const outsideTeacher = await login(browser, 'gvcn@tv2-demo.invalid');
    const outsideStatus = await outsideTeacher.evaluate(async url => {
      const response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      return response.status;
    }, new URL(opened.url()).pathname);
    assert.equal(outsideStatus, 404);
    await outsideTeacher.close();
    await pendingLeave.getByLabel('Nhận xét về đơn').fill(leaveReply);
    await button(pendingLeave, 'Xác nhận').click();
    await pendingLeave.getByText(studentName + ' · Đơn xin nghỉ học · approved', { exact: true }).waitFor();
    await reviewingTeacher.close();

    const leaveAudit = await review.evaluate(async id => {
      const response = await fetch('/api/approvals/student-leave/' + id, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      if (!response.ok) throw new Error('Không đọc được lịch sử phê duyệt: ' + response.status);
      return response.json();
    }, submittedLeaveId);
    assert.equal(leaveAudit.status, 'approved');
    assert.deepEqual(leaveAudit.events.map(event => event.action), ['submitted', 'approved']);
    assert.equal(leaveAudit.events[1].note, leaveReply);

    await parentPage.reload();
    await button(parentPage, 'Đơn xin nghỉ học').click();
    await parentPage.getByText('Lý do: ' + leaveReason, { exact: true }).click();
    await parentPage.getByText(leaveReply, { exact: true }).waitFor();
    const parentEvidence = parentPage.waitForResponse(response => new URL(response.url()).pathname === attachmentUrl);
    await button(parentPage, 'Tải tệp minh chứng').click();
    const original = await parentEvidence;
    assert.equal(original.status(), 200);
    assert.deepEqual(await original.body(), leaveFile);
    const cancellation = await parentPage.evaluate(async ({ approvedId, studentId, invalidDate, date }) => {
      const headers = {
        Authorization: 'Bearer ' + localStorage.getItem('soms_access_token'),
        'Content-Type': 'application/json',
      };
      const root = '/api/parent/leave-requests';
      const post = (path, body) => fetch(root + path, { method: 'POST', headers, body: JSON.stringify(body) });
      const invalid = await post('', { studentId, startDate: invalidDate, endDate: date, reason: 'Ngày sai' });
      const proceduresUrl = '/api/parent/children/' + studentId + '/procedures';
      const procedures = await fetch(proceduresUrl, { headers });
      if (!procedures.ok || !(await procedures.json()).some(item => item.id === approvedId && item.status === 'approved'))
        throw new Error('Thiếu kết quả đơn nghỉ trong trang thủ tục.');
      const pending = await fetch(proceduresUrl, {
        method: 'POST', headers,
        body: JSON.stringify({ category: 'leave', startDate: date, endDate: date, reason: 'Đơn sẽ hủy' }),
      });
      if (!pending.ok) throw new Error(await pending.text());
      const { id } = await pending.json();
      const cancelled = await post('/' + id + '/cancel');
      const repeated = await post('/' + id + '/cancel');
      const decided = await post('/' + approvedId + '/cancel');
      return {
        invalid: invalid.status, cancelled: cancelled.status, state: (await cancelled.json()).status,
        repeated: repeated.status, decided: decided.status,
      };
    }, { approvedId: submittedLeaveId, studentId: leaveStudentId, invalidDate: 'invalid', date: tomorrow });
    assert.deepEqual(cancellation, { invalid: 400, cancelled: 200, state: 'cancelled', repeated: 409, decided: 409 });

    const legacyId = randomUUID();
    const ownerDirectory = '60760000000000000000000000000015';
    const legacyName = `20261213100000_${randomBytes(5).toString('hex').slice(0, 9)}_fixture.pdf`;
    const oldUrl = `/uploads/leave-requests/${ownerDirectory}/${legacyName}`;
    const oldDir = resolve(__dirname, '../../backend/SOMS.Api/wwwroot/uploads/leave-requests', ownerDirectory);
    const oldFile = resolve(oldDir, legacyName);
    await mkdir(oldDir, { recursive: true });
    await writeFile(oldFile, leaveFile, { flag: 'wx' });
    try {
      await withAcademicFixture(client => client.query(`
        INSERT INTO public.student_leave_requests (id, student_id, reason, leave_date, status, attachment_url)
        VALUES ($1, $2, 'Minh chứng cũ', '13/12/2026', 'approved', $3)
      `, [legacyId, leaveStudentId, oldUrl]));
      assert.equal((await parentPage.request.get(new URL(oldUrl, 'http://localhost:5062').href)).status(), 404);
      const legacyDownload = await parentPage.evaluate(async ({ legacyId, studentId }) => {
        const headers = { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') };
        const response = await fetch('/api/parent/leave-requests?studentId=' + studentId, { headers });
        const legacy = (await response.json()).find(item => item.id === legacyId);
        const file = await fetch(legacy.attachmentUrl, { headers });
        return { url: legacy.attachmentUrl, status: file.status, content: await file.text() };
      }, { legacyId, studentId: leaveStudentId });
      assert.deepEqual(legacyDownload, { url: '/api/parent/leave-requests/' + legacyId + '/attachment',
        status: 200, content: leaveFile.toString() });
      const legacyPending = randomUUID();
      await withAcademicFixture(client => client.query(`
        INSERT INTO public.student_leave_requests (id, student_id, reason, leave_date, status)
        VALUES ($1, $2, 'Đơn cũ chờ duyệt', '13/12/2026', 'pending')
      `, [legacyPending, leaveStudentId]));
      const legacyCancellation = await parentPage.evaluate(async ids => {
        const cancel = id => fetch('/api/parent/leave-requests/' + id + '/cancel', {
          method: 'POST', headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
        });
        const pending = await cancel(ids.pending);
        const approved = await cancel(ids.approved);
        return { pending: pending.status, state: (await pending.json()).status, approved: approved.status };
      }, { pending: legacyPending, approved: legacyId });
      assert.deepEqual(legacyCancellation, { pending: 200, state: 'cancelled', approved: 409 });
    } finally {
      await unlink(oldFile);
    }
    console.log('Phụ huynh nộp đơn có tệp, GVCN đúng lớp duyệt và phụ huynh nhận lại quyết định.');
    await page.close();

    page = await login(browser, 'hocsinh@tv2-demo.invalid');
    const studentPage = page;
    await studentPage.goto(new URL('/student/attendance', base).href);
    await studentPage.getByText(attendanceNote, { exact: true }).first().waitFor();
    console.log('Cổng học sinh và phụ huynh hiển thị ca điểm danh giáo viên đã chốt.');
    await studentPage.goto(new URL('/student/timetable', base).href);
    // The student portal has its own timetable. Verify TV2 publication with the student's session.
    const studentSchedule = async () => {
      await studentPage.getByRole('heading', { name: 'Thời khóa biểu học sinh', exact: true }).waitFor();
      const rows = await studentPage.evaluate(async ({ schoolId, date }) => {
        const query = new URLSearchParams({ schoolId, from: date, to: date });
        const response = await fetch('/api/academic/schedule?' + query, {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
        });
        if (!response.ok) throw new Error('Lịch công bố học sinh HTTP ' + response.status);
        return response.json();
      }, { schoolId: demoSchoolId, date: tomorrow });
      return rows.filter(item => item.onDate === tomorrow && item.subjectName === subjectName);
    };
    const initialLessons = await studentSchedule();
    assert.deepEqual(initialLessons.map(item => item.kind), ['lesson']);

    const leaveTeacher = await login(browser, 'giaovien@tv2-demo.invalid');
    await leaveTeacher.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
    await leaveTeacher.getByRole('navigation').getByRole('button', { name: 'Đơn nghỉ', exact: true }).click();
    const teacherLeaveTitle = 'Nghỉ phép giáo viên ' + code;
    const teacherLeaveForm = leaveTeacher.locator('form').filter({ has: button(leaveTeacher, 'Gửi đơn') });
    await teacherLeaveForm.getByLabel('Tiêu đề', { exact: true }).fill(teacherLeaveTitle);
    await teacherLeaveForm.getByLabel('Từ ngày', { exact: true }).fill(tomorrow);
    await teacherLeaveForm.getByLabel('Đến ngày', { exact: true }).fill(tomorrow);
    await teacherLeaveForm.getByLabel('Lý do', { exact: true }).fill('Lịch hẹn cá nhân');
    const leaveSubmitted = leaveTeacher.waitForResponse(response =>
      response.request().method() === 'POST' && new URL(response.url()).pathname.endsWith('/requests/leave'));
    await button(teacherLeaveForm, 'Gửi đơn').click();
    const submittedTeacherLeave = await leaveSubmitted;
    assert.equal(submittedTeacherLeave.status(), 201);
    const { id: teacherLeaveId } = await submittedTeacherLeave.json();
    const leaveCard = leaveTeacher.getByRole('article').filter({ hasText: teacherLeaveTitle });
    await leaveCard.getByText('Đã gửi', { exact: true }).waitFor();
    await leaveCard.getByText(tomorrow.split('-').reverse().join('/'), { exact: true }).waitFor();

    const scheduleRequests = () => academic.evaluate(async day => {
      const response = await fetch('/api/academic/schedule-requests?onDate=' + day, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
      });
      if (!response.ok) throw new Error(await response.text());
      return response.json();
    }, tomorrow);
    assert.equal((await scheduleRequests()).some(item => item.id === teacherLeaveId), false);
    const decisionPath = '/api/academic/teacher-leave/' + teacherLeaveId + '/decision';
    const decideTeacherLeave = (actor, path) => actor.evaluate(async url => {
      const response = await fetch(url, {
        method: 'POST', headers: {
          Authorization: 'Bearer ' + localStorage.getItem('soms_access_token'), 'Content-Type': 'application/json',
        }, body: JSON.stringify({ decision: 'approved' }),
      });
      return response.status;
    }, path);
    assert.equal(await decideTeacherLeave(leaveTeacher, decisionPath), 403);

    await review.goto(new URL('/management/approvals', base).href);
    const teacherLeaveInbox = review.getByRole('region', { name: 'Đơn nghỉ giáo viên', exact: true });
    const approval = teacherLeaveInbox.getByRole('listitem').filter({ hasText: teacherLeaveTitle });
    await button(approval, 'Xử lý đơn nghỉ').click();
    await teacherLeaveInbox.getByLabel('Ghi chú hoặc lý do từ chối').fill('Đã kiểm tra đơn nghỉ');
    const approvedLeave = review.waitForResponse(response => response.request().method() === 'POST' &&
      new URL(response.url()).pathname === decisionPath);
    await button(teacherLeaveInbox, 'Duyệt đơn').click();
    assert.equal((await approvedLeave).status(), 200);
    await approval.waitFor({ state: 'hidden' });
    assert.equal(await decideTeacherLeave(review, decisionPath), 409);
    assert.equal(await decideTeacherLeave(review, decisionPath + '?schoolId=ffffffff-ffff-ffff-ffff-ffffffffffff'), 403);
    const workflow = await withAcademicFixture(db => db.query(`
      SELECT e.event_type, e.note, r.status,
        e.actor_id = '60760000-0000-0000-0000-000000000012'::uuid AS reviewer_matches
      FROM public.workflow_events e JOIN public.workflow_requests r ON r.id = e.request_id
      WHERE e.request_id = $1 AND e.new_status = 'approved'
    `, [teacherLeaveId]));
    assert.deepEqual(workflow.rows, [{
      event_type: 'approved', note: 'Đã kiểm tra đơn nghỉ', status: 'approved', reviewer_matches: true,
    }]);
    assert.ok((await scheduleRequests()).some(item => item.id === teacherLeaveId && item.status === 'approved'));
    await leaveTeacher.reload();
    await leaveTeacher.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
    await leaveCard.getByText('Đã duyệt', { exact: true }).waitFor();

    page = academic;
    await button(academic, 'Tổng quan').click();
    await button(academic, 'Dạy thay và đổi tiết').click();
    const substitute = academic.getByRole('region', { name: 'Yêu cầu lịch' });
    await substitute.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    const slotLabel = `07:00 · ${secondClass} · ${subjectName} · Giáo viên Demo · P101`;
    const uncovered = substitute.getByRole('region', { name: 'Ca cần dạy thay' }).getByRole('listitem').filter({ hasText: slotLabel });
    await button(uncovered, 'Bố trí dạy thay').click();
    await substitute.getByText('Yêu cầu nguồn: ' + teacherLeaveTitle, { exact: false }).waitFor();
    console.log('Đơn nghỉ giáo viên đi qua Phê duyệt và đến đúng ca cần dạy thay của Giáo vụ.');
    await button(substitute, 'Tìm giáo viên rảnh').click();
    await select(substitute, 'Giáo viên thay').selectOption({ label: 'Chủ nhiệm Demo' });
    await button(substitute, 'Lưu phương án nháp').click();
    await button(substitute, 'Gửi duyệt').click();
    await substitute.getByText('Đã gửi duyệt.').waitFor();
    await review.goto(new URL('/management/adjustments', base).href);
    await review.getByLabel('Ngày điều chỉnh').fill(tomorrow);
    await button(review, 'Duyệt và cập nhật lịch').click();
    await review.getByText('Đã duyệt và cập nhật lịch.').waitFor();
    await leaveTeacher.reload();
    await leaveTeacher.getByRole('navigation').getByRole('button', { name: 'Thông báo', exact: true }).click();
    await leaveTeacher.getByRole('heading', { name: 'Lịch học đã được điều chỉnh', exact: true }).waitFor();

    page = await login(browser, 'gvcn@tv2-demo.invalid');
    await page.getByText('Dạy thay ngày ' + tomorrow, { exact: false }).waitFor();
    await button(page, 'Lịch đã công bố').click();
    const teacherSchedule = page.getByRole('region', { name: 'Lịch công bố' });
    await showScheduleForDay(teacherSchedule, tomorrow);
    const substitution = teacherSchedule.getByRole('row').filter({
      has: page.getByRole('cell', { name: subjectName, exact: true }),
    });
    await substitution.getByRole('cell', { name: 'Chủ nhiệm Demo', exact: true }).waitFor();
    await substitution.getByRole('cell', { name: 'Dạy thay', exact: true }).waitFor();
    await teacherSchedule.getByText('Dạy thay ngày ' + tomorrow, { exact: false }).waitFor();
    await button(page, 'Về tổng quan').click();
    await page.waitForURL(url => url.pathname === '/teacher/dashboard');
    await page.close();

    page = leaveTeacher;
    await page.getByText('Dạy thay ngày ' + tomorrow, { exact: false }).waitFor();
    await button(page, 'Lịch đã công bố').click();
    const originalSchedule = page.getByRole('region', { name: 'Lịch công bố' });
    await originalSchedule.getByText('Dạy thay ngày ' + tomorrow, { exact: false }).waitFor();
    await showScheduleForDay(originalSchedule, tomorrow);
    await originalSchedule.getByText('Không có ca đã công bố trong khoảng ngày này.').waitFor();
    await page.close();

    await withAcademicFixture(async db => {
      const removed = await db.query(`DELETE FROM public.role_permissions
        WHERE role_code = 'teacher' AND permission_code = 'teaching_schedule.view'`);
      assert.equal(removed.rowCount, 1);
      try {
        page = await login(browser, 'giaovien@tv2-demo.invalid');
        await page.getByRole('heading', { name: 'Tổng quan giảng dạy', exact: true }).waitFor();
        assert.equal(await button(page, 'Lịch đã công bố').count(), 0);
        await page.goto(new URL('/teacher/schedule', base).href);
        await page.getByText('Giáo viên có quyền xem lịch', { exact: true }).waitFor();
        const forbidden = await page.evaluate(async () => (await fetch('/api/academic/schedule/context', {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('soms_access_token') },
        })).status);
        assert.equal(forbidden, 403);
        await page.close();
      } finally {
        await db.query(`INSERT INTO public.role_permissions (role_code, permission_code)
          VALUES ('teacher', 'teaching_schedule.view') ON CONFLICT DO NOTHING`);
      }
    });
    page = academic;
    console.log('Dashboard giáo viên phản ánh ca dạy thay và chặn điều hướng khi thiếu quyền.');

    await button(academic, 'Lịch kiểm tra').click();
    const exams = academic.getByRole('region', { name: 'Lịch kiểm tra' });
    await select(exams, 'Học kỳ kiểm tra').selectOption(semesterId);
    await button(exams, 'Thêm ca kiểm tra').click();
    await select(exams, 'Lớp kiểm tra').selectOption({ label: `${secondClass} · ${secondClass}` });
    await select(exams, 'Môn kiểm tra').selectOption({ label: `${subject} · ${subjectName}` });
    await select(exams, 'Phòng kiểm tra').selectOption({ label: 'P101' });
    await exams.getByLabel('Bắt đầu theo giờ thiết bị').fill(tomorrow + 'T09:00');
    await exams.getByLabel('Kết thúc theo giờ thiết bị').fill(tomorrow + 'T10:00');
    await exams.getByLabel('GVDEMO1 · Giáo viên Demo', { exact: true }).check();
    await button(exams, 'Lưu lịch kiểm tra').click();
    await exams.getByRole('alert').filter({ hasText: 'Giám thị nghỉ phép, ngoài phạm vi trường hoặc không còn hiệu lực.' }).waitFor();
    await exams.getByLabel('GVDEMO1 · Giáo viên Demo', { exact: true }).uncheck();
    await exams.getByLabel('GVDEMO4 · Chủ nhiệm Demo', { exact: true }).check();
    await button(exams, 'Lưu lịch kiểm tra').click();
    await button(exams, 'Công bố').click();
    await exams.getByText('Đã công bố ca kiểm tra.').waitFor();

    page = await login(browser, 'giaovien@tv2-demo.invalid');
    const examResponse = page.waitForResponse(response => /\/api\/teacher\/assignments\/[^/]+\/exams$/.test(response.url()));
    await page.getByLabel('Phân công', { exact: true }).selectOption({ label: assignmentLabel });
    await page.getByRole('navigation').getByRole('button', { name: 'Lịch kiểm tra', exact: true }).click();
    const teacherExams = await examResponse;
    assert.equal(teacherExams.status(), 200);
    const teacherExamRows = await teacherExams.json();
    assert.equal(teacherExamRows.length, 1);
    const examStart = await page.evaluate(startsAt => new Date(startsAt).toLocaleString('vi-VN'),
      teacherExamRows[0].startsAt);
    await page.getByRole('heading', { name: 'Lịch kiểm tra', exact: true }).locator('..')
      .getByText(examStart, { exact: false }).waitFor();
    await page.close();
    page = academic;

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
    const published = await studentSchedule();
    assert.deepEqual(published.map(item => item.kind).sort(), ['exam', 'lesson']);
    const lesson = published.find(item => item.kind === 'lesson');
    assert.ok(lesson.staffId && lesson.originalStaffId && lesson.staffId !== lesson.originalStaffId);
    assert.equal(lesson.teacherName, 'Chủ nhiệm Demo');
    console.log('API Giáo vụ trả về tiết dạy thay và ca kiểm tra đã công bố cho học sinh.');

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
    if (process.env.SOMS_TEST_LOCKED_GRADE === '1') await verifyLockedGrade(browser, 'Kiểm tra smoke ' + code);
  } catch (error) {
    console.error(error.message);
    if (page) {
      console.error('Trang lỗi: ' + new URL(page.url()).pathname);
      const calendar = page.getByRole('region', { name: 'Lịch công bố' });
      if (await calendar.count()) console.error('Trạng thái lịch:', (await calendar.innerText()).slice(0, 500));
      else console.error('Nội dung cổng:', (await page.locator('body').innerText()).slice(0, 650));
    }
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

void run();
