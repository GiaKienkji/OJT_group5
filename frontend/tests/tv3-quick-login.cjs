const assert = require('node:assert/strict');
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
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
