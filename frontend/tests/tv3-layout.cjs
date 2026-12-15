const assert = require('node:assert/strict');
const { chromium } = require(process.env.SOMS_PLAYWRIGHT_MODULE ?? 'playwright-core');
const base = process.env.SOMS_DEMO_URL ?? 'http://localhost:5173';

async function check(page, name, links) {
  await page.goto(new URL('/login', base).href);
  await page.getByRole('button', { name, exact: true }).click();
  const nav = page.getByRole('navigation', { name: /Điều hướng/ });
  await nav.waitFor();
  if (name === 'Giáo viên') {
    const assignment = page.getByLabel('Phân công', { exact: true });
    await assignment.locator('option').nth(1).waitFor({ state: 'attached' });
    await assignment.selectOption({ index: 1 });
  }
  // In the academic smoke fixture the subject teacher also manages a class.
  if (name === 'Giáo viên') {
    await nav.getByRole('button', { name: 'Chủ nhiệm', exact: true }).click();
    const homeroom = page.getByLabel('Lớp chủ nhiệm', { exact: true });
    await homeroom.locator('option').nth(1).waitFor({ state: 'attached' });
    await homeroom.selectOption({ index: 1 });
    await page.getByRole('heading', { name: 'Kết quả học tập theo môn' }).waitFor();
  }
  const openPage = async ([label, id]) => {
    const button = nav.getByRole('button', { name: label, exact: true });
    await button.click();
    await page.locator('#tv3-' + id).waitFor();
    assert.equal(new URL(page.url()).pathname, (name === 'Tổ trưởng' ? '/department/' : '/teacher/') + id);
    assert.equal(await button.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('main h2[id^="tv3-"]').count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label);
  };
  await openPage(links[0]);
  await page.reload();
  await page.locator('#tv3-' + links[0][1]).waitFor();
  await openPage(links[1]);
  await page.goBack();
  await page.locator('#tv3-' + links[0][1]).waitFor();
  await page.goForward();
  await page.locator('#tv3-' + links[1][1]).waitFor();
  for (const width of [1440, 820, 375]) {
    await page.setViewportSize({ width, height: 860 });
    await nav.getByRole('button', { name: 'Tổng quan' }).click();
    await page.getByLabel(name === 'Tổ trưởng' ? 'Tổ chuyên môn' : 'Trường', { exact: true }).waitFor();
    assert.equal(await page.locator('main h2[id^="tv3-"]').count(), 0);
    if (process.env.TV3_SCREENSHOTS) {
      await page.screenshot({ path: process.env.TV3_SCREENSHOTS + '/' + links[0][1] + width + '.png' });
    }
    for (const link of links) await openPage(link);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width);
    console.log(name, width, 'OK');
  }
  if (name === 'Giáo viên') {
    await nav.getByRole('button', { name: 'Lịch đã công bố' }).click();
    await page.getByRole('region', { name: 'Lịch công bố' }).waitFor();
    await nav.getByRole('button', { name: 'Về tổng quan' }).click();
    await page.getByRole('heading', { name: 'Tổng quan giảng dạy' }).waitFor();
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.SOMS_CHROME_BIN });
  try {
    for (const [name, links] of [
      ['Giáo viên', [['Sổ điểm', 'grades'], ['Lịch kiểm tra', 'exams'], ['Điểm danh & đổi tiết', 'attendance'], ['Dạy thay', 'cover'], ['Đơn nghỉ', 'leave'],
        ['Nhiệm vụ', 'tasks'], ['Thiết bị', 'assets'], ['Thông báo', 'inbox']]],
      ['Tổ trưởng', [['Phân công', 'assignments'], ['Đề xuất phân công', 'proposals'], ['Kế hoạch tổ', 'plans'], ['Họp tổ', 'meetings'],
        ['Thông báo tổ', 'broadcast'], ['Đơn nghỉ & đổi tiết', 'requests'],
        ['Đề xuất dạy thay', 'replacement'], ['Tiến độ nhập điểm', 'progress'], ['Nhiệm vụ tổ', 'delegate']]],
      ['Chủ nhiệm', [['Chủ nhiệm', 'class'], ['Trao đổi phụ huynh', 'chat']]],
    ]) {
      const page = await browser.newPage();
      page.setDefaultTimeout(15000);
      await check(page, name, links);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
