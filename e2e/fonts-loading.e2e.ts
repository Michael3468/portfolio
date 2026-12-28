import { expect, test } from '@playwright/test';

/**
 * Проверяет, что self-hosted WOFF2 встроены в CSS-сборку, отдаются сервером
 * без внешних запросов и загружаются браузером.
 */
test('self-hosted fonts are present in CSS and load successfully', async ({ page, request }) => {
  const pageResponse = await request.get('/');
  expect(pageResponse.status()).toBe(200);

  const html = await pageResponse.text();
  expect(html).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  expect(html).not.toMatch(/<link\b[^>]*rel=["']preconnect["']/i);

  const linkTags = html.match(/<link\b[^>]*>/g) ?? [];
  const stylesheetHrefs = linkTags
    .filter((tag) => tag.includes('rel="stylesheet"'))
    .map((tag) => tag.match(/href="([^"]+)"/)?.[1])
    .filter((href): href is string => href !== undefined && href.startsWith('/assets/'));
  expect(stylesheetHrefs.length).toBeGreaterThan(0);

  const fontPaths = new Set<string>();
  const styleSheets: string[] = [];
  for (const href of stylesheetHrefs) {
    const cssResponse = await request.get(href);
    expect(cssResponse.status()).toBe(200);

    const css = await cssResponse.text();
    expect(css).not.toContain('@import');
    expect(css).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
    styleSheets.push(css);
    for (const [, fontPath] of css.matchAll(/url\((?:["']?)([^)"']+\.woff2)(?:["']?)\)/g)) {
      fontPaths.add(new URL(fontPath, new URL(href, 'http://localhost:4174')).pathname);
    }
  }

  const bundledCss = styleSheets.join('\n');
  const normalizedCss = bundledCss.replaceAll('"', '');
  expect(bundledCss.match(/@font-face/g)?.length).toBeGreaterThan(0);
  for (const family of ['DM Sans', 'Poppins', 'Raleway']) {
    expect(normalizedCss).toContain(`font-family:${family}`);
  }
  expect(fontPaths.size).toBeGreaterThan(0);

  for (const fontPath of fontPaths) {
    const fontResponse = await request.get(fontPath);
    expect(fontResponse.status()).toBe(200);
    expect(fontResponse.headers()['content-type']).toContain('font/woff2');
    expect((await fontResponse.body()).subarray(0, 4).toString()).toBe('wOF2');
  }

  await page.goto('/');
  const loadedFamilies = await page.evaluate(async () => {
    const loadedFonts = await Promise.all([
      document.fonts.load('400 16px "DM Sans"'),
      document.fonts.load('500 16px "DM Sans"'),
      document.fonts.load('700 16px "DM Sans"'),
      document.fonts.load('400 16px Poppins'),
      document.fonts.load('500 16px Poppins'),
      document.fonts.load('700 16px Poppins'),
      document.fonts.load('100 16px Raleway'),
    ]);
    await document.fonts.ready;

    return loadedFonts.map((fonts) => fonts.length > 0);
  });
  expect(loadedFamilies).toEqual([true, true, true, true, true, true, true]);
});
