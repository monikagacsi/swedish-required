import { open, test } from '../page/sample';

test('the picture in the README', async ({ page }) => {
  await open(page);
  await page.screenshot({ path: 'docs/screenshot.png' });
});
