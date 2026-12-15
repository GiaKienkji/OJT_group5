const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');

const base = process.env.SOMS_DEMO_URL ?? 'http://localhost:5173';
const roles = [
  ['Giáo vụ', 'academic'],
  ['Ban Giám hiệu', 'management'],
  ['Tổ trưởng', 'department'],
  ['Giáo viên', 'teacher'],
  ['Chủ nhiệm', 'teacher'],
  ['Cơ sở vật chất', 'facilities'],
  ['Học sinh', 'student'],
  ['Phụ huynh', 'parent'],
];
const teacherDashboardApis = [
  '/api/teacher/assignments',
  '/api/teacher/schools',
  '/api/teacher/notifications',
  '/api/homeroom-chat/contacts',
];

async function verifyLeaveDates(teacher, head) {
  const title = 'Xin nghỉ phép ' + randomUUID().slice(0, 8);
  const iso = offset => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const dates = [[iso(30), iso(30)], [iso(31), iso(32)]];
  const card = (page, start) => page.getByRole('article').filter({ hasText: title })
    .filter({ hasText: start.split('-').reverse().join('/') });
  await teacher.getByRole('navigation').getByRole('button', { name: 'Đơn nghỉ', exact: true }).click();
  for (const [start, end] of dates) {
    await teacher.getByLabel('Tiêu đề', { exact: true }).fill(title);
    await teacher.getByLabel('Từ ngày', { exact: true }).fill(start);
    await teacher.getByLabel('Đến ngày', { exact: true }).fill(end);
    await teacher.getByLabel('Lý do', { exact: true }).fill('Việc gia đình');
    await teacher.getByRole('button', { name: 'Gửi đơn', exact: true }).click();
    await card(teacher, start).getByText('Đã gửi', { exact: true }).waitFor();
  }
  await head.getByRole('navigation').getByRole('button', { name: 'Đơn nghỉ & đổi tiết' }).click();
  for (const [start, end] of dates) {
    const row = card(head, start);
    const comment = 'Nhận xét cho ' + start;
    await row.getByLabel('Nhận xét đơn nghỉ').fill(comment);
    await row.getByRole('button', { name: 'Gửi nhận xét' }).click();
    await row.getByText(comment, { exact: false }).waitFor();
    await head.reload();
    await head.getByLabel('Tổ chuyên môn', { exact: true }).selectOption({ label: 'Tổ chuyên môn Demo' });
    await row.getByText(comment, { exact: false }).waitFor();
    for (const page of [teacher, head]) {
      const times = card(page, start).locator('time');
      const values = await times.evaluateAll(nodes => nodes.map(node => node.dateTime));
      assert.deepEqual(values.slice(0, -1), start === end ? [start] : [start, end]);
      assert.ok(Number.isFinite(Date.parse(values.at(-1))));
    }
  }
  if (process.env.TV3_SCREENSHOTS) {
    await head.screenshot({ path: process.env.TV3_SCREENSHOTS + '/requests.png' });
  }
}

async function verifyTaskFeedback(browser) {
  const head = await browser.newPage();
  const teacher = await browser.newPage();
  const title = 'Nhiệm vụ smoke ' + randomUUID();
  const feedback = 'Cần thêm tài liệu trước khi hoàn thành.';
  try {
    await head.goto(new URL('/login', base).href);
    await head.getByRole('button', { name: 'Tổ trưởng', exact: true }).click();
    await head.getByLabel('Tổ chuyên môn', { exact: true }).selectOption({ label: 'Tổ chuyên môn Demo' });
    await head.getByRole('navigation').getByRole('button', { name: 'Nhiệm vụ tổ', exact: true }).click();
    await head.getByLabel('Giáo viên', { exact: true }).selectOption({ label: 'Giáo viên Demo' });
    await head.getByLabel('Tên nhiệm vụ', { exact: true }).fill(title);
    await head.getByRole('button', { name: 'Giao nhiệm vụ', exact: true }).click();
    await head.getByText(title + ' · todo', { exact: true }).waitFor();

    await teacher.goto(new URL('/login', base).href);
    await teacher.getByRole('button', { name: 'Giáo viên', exact: true }).click();
    await teacher.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
    await teacher.getByRole('navigation').getByRole('button', { name: 'Nhiệm vụ', exact: true }).click();
    const response = teacher.getByRole('textbox', { name: 'Phản hồi nhiệm vụ ' + title, exact: true });
    await response.fill(feedback);
    await response.locator('..').getByRole('button', { name: 'Báo vướng mắc' }).click();
    await teacher.getByText(title + ' · blocked', { exact: true }).waitFor();

    await head.reload();
    await head.getByLabel('Tổ chuyên môn', { exact: true }).selectOption({ label: 'Tổ chuyên môn Demo' });
    const task = head.getByText(title + ' · blocked', { exact: true });
    const taskRow = task.locator('..');
    await taskRow.getByText('Phản hồi: ' + feedback, { exact: true }).waitFor();
    await taskRow.getByRole('button', { name: 'Xác nhận hoàn thành' }).click();
    await head.getByText(title + ' · done', { exact: true }).waitFor();

    const notice = 'Thông báo smoke ' + randomUUID();
    const meeting = 'Họp tổ smoke ' + randomUUID();
    await head.getByRole('navigation').getByRole('button', { name: 'Thông báo tổ', exact: true }).click();
    await head.getByLabel('Tiêu đề thông báo tổ').fill(notice);
    await head.getByLabel('Nội dung thông báo tổ').fill('Đọc trước tài liệu họp tổ.');
    const sent = head.waitForResponse(response =>
      response.url().endsWith('/notifications') && response.request().method() === 'POST');
    await head.getByRole('button', { name: 'Gửi thông báo', exact: true }).click();
    assert.equal((await sent).status(), 200);
    await head.getByRole('navigation').getByRole('button', { name: 'Họp tổ', exact: true }).click();
    await head.getByLabel('Tên cuộc họp').fill(meeting);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    await head.locator('input[name="startsAt"]').fill(tomorrow + 'T09:00');
    await head.locator('input[name="endsAt"]').fill(tomorrow + 'T10:00');
    await head.getByRole('button', { name: 'Tạo lịch và gửi lời mời' }).click();
    const scheduled = head.locator('article').filter({ has: head.getByRole('heading', { name: meeting }) });
    await scheduled.getByText(/^2 lời mời/).waitFor();

    await teacher.getByRole('navigation').getByRole('button', { name: 'Thông báo', exact: true }).click();
    await teacher.reload();
    await teacher.getByRole('heading', { name: meeting, exact: true }).waitFor();
    const received = teacher.locator('article').filter({ has: teacher.getByRole('heading', { name: notice }) });
    await received.getByRole('button', { name: 'Xác nhận đã đọc' }).click();
    await received.getByRole('button', { name: 'Xác nhận đã đọc' }).waitFor({ state: 'hidden' });
    await teacher.reload();
    await received.getByRole('heading', { name: notice, exact: true }).waitFor();
    assert.equal(await received.getByRole('button', { name: 'Xác nhận đã đọc' }).count(), 0);

    await verifyLeaveDates(teacher, head);

    // The other member has an active staff link but no teaching assignment.
    const unassigned = await browser.newPage();
    try {
      await unassigned.goto(new URL('/login', base).href);
      await unassigned.getByRole('button', { name: 'Chủ nhiệm', exact: true }).click();
      await unassigned.getByText('Chưa có phân công giảng dạy.', { exact: true }).waitFor();
      await unassigned.getByRole('navigation').getByRole('button', { name: 'Thông báo', exact: true }).click();
      const inbox = unassigned.getByRole('heading', { name: 'Thông báo nhà trường', exact: true }).locator('..');
      const copy = inbox.locator('article').filter({ hasText: notice });
      const confirm = copy.getByRole('button', { name: 'Xác nhận đã đọc' });
      await confirm.click();
      await confirm.waitFor({ state: 'hidden' });
      await unassigned.reload();
      await copy.getByRole('heading', { name: notice, exact: true }).waitFor();
      assert.equal(await confirm.count(), 0);

      // No eligible school: do not send a request that the API must reject.
      const inboxRoute = '**/api/teacher/notifications';
      const schoolsRoute = '**/api/teacher/schools';
      let requests = 0;
      await unassigned.route(inboxRoute, route => {
        requests++;
        return route.fulfill({ status: 403 });
      });
      await unassigned.route(schoolsRoute, route => route.fulfill({ json: [] }));
      const guidance = inbox.getByText(/liên hệ quản trị viên/);
      await unassigned.reload();
      await guidance.waitFor();
      assert.equal(requests, 0);

      // Permission can also be revoked after the school list has loaded.
      await unassigned.unroute(schoolsRoute);
      await unassigned.reload();
      await guidance.waitFor();
      assert.ok(requests > 0);
      assert.equal(await inbox.getByText(/403/).count(), 0);
      await unassigned.unroute(inboxRoute);
      await unassigned.reload();
      await copy.getByRole('heading', { name: notice, exact: true }).waitFor();
      assert.equal(await confirm.count(), 0);
    } finally {
      await unassigned.close();
    }
  } finally {
    await Promise.all([head.close(), teacher.close()]);
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.SOMS_CHROME_BIN });
  try {
    for (const [label, route] of roles) {
      const page = await browser.newPage();
      try {
        await page.goto(new URL('/login', base).href);
        await page.getByRole('button', { name: label, exact: true }).click();
        await page.waitForURL(url => url.pathname === '/' + route + '/dashboard');
        const endpoints = ['/api/auth/me', ...(route === 'teacher' ? teacherDashboardApis : [])];
        const statuses = await page.evaluate(async (paths) => {
          const token = localStorage.getItem('soms_access_token');
          return Promise.all(paths.map(async path =>
            (await fetch(path, { headers: { Authorization: 'Bearer ' + token } })).status));
        }, endpoints);
        for (const [index, status] of statuses.entries()) {
          assert.equal(status, 200, label + ' ' + endpoints[index]);
        }
        if (label === 'Chủ nhiệm') {
          await page.getByText('Chưa có phân công giảng dạy.', { exact: true }).waitFor();
          await page.getByLabel('Trường', { exact: true }).selectOption({ label: 'Trường Giáo vụ Demo' });
          await page.getByRole('navigation').getByRole('button', { name: 'Nhiệm vụ', exact: true }).click();
          await page.getByText('Chưa có nhiệm vụ được giao.', { exact: true }).waitFor();
        }
      } finally {
        await page.close();
      }
    }

    const page = await browser.newPage();
    await page.addInitScript(() => {
      if (localStorage.getItem('tv3-smoke-initialized')) return;
      localStorage.setItem('tv3-smoke-initialized', 'yes');
      localStorage.setItem('soms_access_token', 'mock_jwt_token_for_demo_stale');
      localStorage.setItem('soms_user_profile', JSON.stringify({ defaultDashboard: '/teacher/dashboard' }));
    });
    await page.goto(new URL('/teacher/dashboard', base).href);
    await page.getByRole('button', { name: 'Giáo viên', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('soms_access_token')), null);
    await page.route('**/api/auth/login', route => route.fulfill({
      status: 401, json: { message: 'Tài khoản demo bị từ chối.' },
    }));
    await page.getByRole('button', { name: 'Giáo viên', exact: true }).click();
    await page.getByText('Tài khoản demo bị từ chối.', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/login');
    assert.equal(await page.evaluate(() => localStorage.getItem('soms_access_token')), null);
    console.log('TV3 quick login passed for eight accounts, stale session and rejected credentials.');
    await verifyTaskFeedback(browser);
    console.log('TV3 task feedback, department meeting, notice delivery and read confirmation passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
