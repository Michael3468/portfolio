import { expect, test } from '@playwright/test';

const GOOGLE_FONTS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Poppins:wght@400;500;700&family=Raleway:wght@100&display=swap';

/**
 * E2E: Google Fonts подключены через `<link>` в `index.html` с `preconnect`,
 * а не через `@import` внутри CSS. `@import` создаёт цепочку запросов
 * (CSS приложения → CSS шрифтов → файлы шрифтов) и задерживает загрузку.
 */
test('fonts are linked from index.html with preconnect instead of CSS @import', async ({
  request,
}) => {
  const pageResponse = await request.get('/');
  expect(pageResponse.status()).toBe(200);

  const html = await pageResponse.text();
  const linkTags = html.match(/<link\b[^>]*>/g) ?? [];
  const hasLink = (rel: string, href: string, extra?: string): boolean =>
    linkTags.some(
      (tag) =>
        tag.includes(`rel="${rel}"`) &&
        tag.includes(`href="${href}"`) &&
        (extra === undefined || tag.includes(extra)),
    );

  expect(hasLink('preconnect', 'https://fonts.googleapis.com')).toBe(true);
  expect(hasLink('preconnect', 'https://fonts.gstatic.com', 'crossorigin')).toBe(true);
  expect(
    hasLink('stylesheet', GOOGLE_FONTS_CSS_URL) ||
      hasLink('stylesheet', GOOGLE_FONTS_CSS_URL.replaceAll('&', '&amp;')),
  ).toBe(true);

  // В собранном CSS приложения не должно оставаться внешних @import:
  // стили шрифтов запрашиваются напрямую из HTML.
  const stylesheetHrefs = linkTags
    .filter((tag) => tag.includes('rel="stylesheet"'))
    .map((tag) => tag.match(/href="([^"]+)"/)?.[1])
    .filter((href): href is string => href !== undefined && href.startsWith('/assets/'));
  expect(stylesheetHrefs.length).toBeGreaterThan(0);

  for (const href of stylesheetHrefs) {
    const cssResponse = await request.get(href);
    expect(cssResponse.status()).toBe(200);

    const css = await cssResponse.text();
    expect(css).not.toContain('@import');
    expect(css).not.toContain('fonts.googleapis.com');
  }
});
