const assert = require('node:assert/strict');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');

const base = process.env.SOMS_DEMO_URL ?? 'http://127.0.0.1:5173';
const password = process.env.SOMS_ACADEMIC_DEMO_PASSWORD;
const executablePath = process.env.SOMS_CHROME_BIN;
const swapDate = process.env.SOMS_ACADEMIC_SWAP_DATE;
const leaveDate = process.env.SOMS_ACADEMIC_LEAVE_DATE;
if (!password || !executablePath || !swapDate || !leaveDate)
  throw new Error('Set SOMS_ACADEMIC_DEMO_PASSWORD, SOMS_CHROME_BIN, SOMS_ACADEMIC_SWAP_DATE and SOMS_ACADEMIC_LEAVE_DATE.');

const address = (path) => new URL(path, base).href;
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const region = (page) => page.getByRole('region', { name: 'Yêu cầu lịch' });
const field = (scope, label) => scope.locator('label').filter({ hasText: label }).locator('select');
async function login(browser, account) {
  const page = await browser.newPage({ timezoneId: 'Asia/Ho_Chi_Minh' });
  page.setDefaultTimeout(20000);
  await page.goto(address('/login'));
  await page.getByPlaceholder('Nhập email hoặc mã tài khoản').fill(`${account}@tv2-workflow.invalid`);
  await page.getByPlaceholder('Nhập mật khẩu').fill(password);
  await button(page.locator('form'), 'Đăng nhập').click();
  await page.waitForURL(url => url.pathname.endsWith('/dashboard'));
  return page;
}

async function request(page, path, options = {}) {
  const token = await page.evaluate(() => localStorage.getItem('soms_access_token'));
  const response = await page.request.fetch(address(path), {
    ...options, headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status(), options.expected ?? 200, `${path} · ${await response.text()}`);
  return response;
}

async function run() {
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const staff = await login(browser, 'giaovu');
    const reviewer = await login(browser, 'bgh');
    const pupil = await login(browser, 'hs');
    const parent = await login(browser, 'ph');
    const teacher = await login(browser, 'gv3');
    const outsider = await login(browser, 'ngoai');
    await staff.goto(address('/academic/events'));
    await reviewer.goto(address('/management/adjustments'));

    const on = (date) => `/api/academic/schedule?from=${date}&to=${date}`;
    const pupilLesson = async date => (await (await request(pupil, on(date))).json()).find(row => ['6A1', '6D1'].includes(row.classCode));
    const adjust = async (date, kind) => {
      const before = await pupilLesson(date);
      const area = region(staff);
      await button(area, 'Cần xử lý').click();
      await area.getByLabel('Ngày điều chỉnh').fill(date);
      const source = area.locator('li').filter({ hasText: kind === 'swap' ? /Đổi hai tiết để|Đề nghị đổi tiết/ : /Giáo viên nghỉ phép đã duyệt|Đơn nghỉ phép/ });
      const completed = area.locator('li').filter({ hasText: kind === 'swap' ? 'Đổi tiết · Đã áp dụng' : 'Dạy thay · Đã áp dụng' });
      const existing = await (await request(staff, `/api/academic/adjustments?onDate=${date}`)).json();
      if (!existing.some(row => row.status === 'completed')) {
        try { await button(source, 'Lập phương án').click(); }
        catch (error) { throw new Error(`${error.message}\n${await area.innerText()}`); }
        if (kind === 'swap') {
          const target = field(area, 'Ca đổi cùng ngày');
          await target.selectOption(await target.locator('option').filter({ hasText: /6[AD]2/ }).getAttribute('value'));
        }
        else {
          const target = field(area, /^Ca học/);
          await target.selectOption(await target.locator('option').filter({ hasText: /6[AD]1/ }).getAttribute('value'));
          await button(area, 'Tìm giáo viên rảnh').click();
          const teachers = field(area, 'Giáo viên thay');
          await teachers.selectOption(await teachers.locator('option').filter({ hasText: /Giáo viên Thay Demo|Đỗ Quang Huy/ }).getAttribute('value'));
        }
        await button(area, 'Lưu phương án nháp').click();
        await button(area, 'Gửi duyệt').last().click();
        await area.getByText('Đã gửi duyệt.', { exact: true }).waitFor();
        assert.deepEqual(await pupilLesson(date), before);
        const row = (await (await request(staff, `/api/academic/adjustments?onDate=${date}`)).json()).find(item => item.status === 'submitted');
        await request(staff, `/api/academic/adjustments/${row.id}/approve`, { method: 'POST', expected: 403 });
        const review = region(reviewer);
        await review.getByLabel('Ngày điều chỉnh').fill(date);
        await button(review, 'Duyệt và cập nhật lịch').first().click();
        await review.getByText('Đã duyệt và cập nhật lịch.', { exact: true }).waitFor();
        await request(reviewer, `/api/academic/adjustments/${row.id}/approve`, { method: 'POST' });
        await staff.reload();
        await area.getByLabel('Ngày điều chỉnh').fill(date);
      }
      await button(area, 'Đã xử lý').click();
      await completed.first().waitFor();
      const after = await pupilLesson(date);
      assert.equal(before.id, after.id);
      if (kind === 'swap') assert.equal(after.roomCode, 'D102');
      else assert.match(after.teacherName, /Giáo viên Thay Demo|Đỗ Quang Huy/);
      console.log(`${kind} ${date}: thấy lịch đã cập nhật qua API học sinh và lịch sử Giáo vụ`);
    };
    await adjust(swapDate, 'swap');
    await adjust(leaveDate, 'substitution');

    const noticesPath = '/api/academic/schedule/notices';
    for (const page of [pupil, parent]) {
      const notices = await (await request(page, noticesPath)).json();
      assert.equal(notices.filter(row => row.onDate === swapDate && row.kind === 'swap').length, 1);
      assert.equal(notices.filter(row => row.onDate === leaveDate && row.kind === 'substitution').length, 1);
    }
    assert.equal((await (await request(teacher, noticesPath)).json()).filter(row => row.onDate === leaveDate).length, 1);
    assert.deepEqual(await (await request(outsider, noticesPath)).json(), []);
    const [school] = await (await request(staff, '/api/academic/events/context')).json();
    await request(outsider, `${noticesPath}?schoolId=${school.id}`, { expected: 403 });
    await pupil.goto(address('/student/timetable'));
    await pupil.getByText(`Đổi tiết ngày ${swapDate}`, { exact: false }).waitFor();
    await pupil.getByText(`Dạy thay ngày ${leaveDate}`, { exact: false }).waitFor();

    const earlier = new Date(Date.parse(swapDate + 'T00:00:00Z') - 7 * 86400000).toISOString().slice(0, 10);
    const range = `from=${earlier}&to=${leaveDate}`;
    const progress = await (await request(staff, `/api/academic/reports/progress?${range}`)).json();
    assert.equal(progress.attendance.find(row => ['6A1', '6D1'].includes(row.classCode)).completed, 1);
    const grade = progress.grades.find(row => row.title === 'Bài kiểm tra Demo');
    assert.equal(grade.entered, 1);
    assert.ok(grade.expected >= 2);
    const summary = await (await request(staff, `/api/academic/reports/schedule?${range}`)).json();
    assert.deepEqual([summary.moved, summary.substituted], [2, 1]);
    assert.match(await (await request(staff, `/api/academic/reports/schedule?${range}&csv=true`)).text(), /D102/);
    await staff.goto(address('/academic/reports'));
    await staff.getByLabel('Từ ngày').fill(earlier);
    await staff.getByLabel('Đến ngày').fill(leaveDate);
    await button(staff, 'Xem báo cáo').click();
    await button(staff, 'Lịch giảng dạy').click();
    await staff.getByText(/2 ca đổi tiết · 1 ca dạy thay/).waitFor();
    const exportFile = staff.waitForEvent('download');
    await button(staff, 'Xuất lịch CSV').click();
    assert.equal((await exportFile).suggestedFilename(), 'lich-giang-day.csv');

    await staff.goto(address('/academic/students'));
    await staff.getByText('Nhập danh sách học sinh', { exact: true }).click();
    const imports = staff.getByRole('region', { name: 'Nhập danh sách học sinh' });
    const csv = 'student_code,full_name,date_of_birth,admitted_on,status\nTV2-CSV-SMOKE,Học sinh CSV Demo,,,enrolled';
    await imports.getByLabel('Tệp CSV').setInputFiles({ name: 'demo.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await button(imports, 'Xem trước').click();
    const preview = imports.getByText(/Dòng 2 · TV2-CSV-SMOKE/);
    await preview.waitFor();
    if ((await preview.textContent()).includes('enrolled')) {
      await button(imports, 'Nhập toàn bộ').click();
      await imports.getByText('Đã nhập 1 học sinh.', { exact: true }).waitFor();
    } else await imports.getByText(/Mã đã tồn tại trong trường/).waitFor();

    await staff.goto(address('/academic/classes'));
    const classExport = staff.waitForEvent('download');
    await button(staff, 'Xuất danh sách lớp CSV').click();
    assert.equal((await classExport).suggestedFilename(), 'danh-sach-lop.csv');
    await staff.getByText('Khối lớp của trường', { exact: true }).click();
    const gradeList = staff.getByRole('list', { name: 'Khối lớp hiện có' });
    await gradeList.getByText('Khối 6', { exact: true }).waitFor();
    assert.equal(await field(staff, 'Khối muốn thêm').locator('option').filter({ hasText: /^Khối 6$/ }).count(), 0);

    await staff.goto(address('/academic/account'));
    await staff.getByText(/giaovu@tv2-workflow\.invalid/).last().waitFor();
    await staff.getByLabel('Mật khẩu hiện tại').fill('invalid-current-password');
    await staff.getByLabel('Mật khẩu mới', { exact: true }).fill('invalid-flow-example-123!');
    await staff.getByLabel('Xác nhận mật khẩu mới').fill('invalid-flow-example-123!');
    await button(staff, 'Đổi mật khẩu').click();
    await staff.getByText(/Mật khẩu hiện tại không đúng/).waitFor();
    console.log('Thông báo đúng người và đúng trường. Báo cáo, nhập/xuất CSV, khối lớp và màn tài khoản đạt smoke.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
