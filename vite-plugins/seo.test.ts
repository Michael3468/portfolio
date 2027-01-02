import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ResolvedConfig } from 'vite';
import { afterEach, describe, expect, it } from 'vitest';

import {
  INDEXABLE_PAGES,
  NOT_FOUND_PAGE,
  OG_IMAGE,
  SITE_URL,
  STATIC_PAGES,
  TWITTER_CARD,
} from '../src/shared/constants/seo.js';
import seoPlugin, {
  buildContentSecurityPolicy,
  buildProjectPages,
  buildSecurityHeaders,
  getThemeScriptHash,
  PROJECTS_DATA_PATH,
  PROJECTS_IMAGES_DIR,
  readProjects,
  renderHead,
  renderHeaders,
  renderRedirects,
  renderRobots,
  renderSitemap,
  SEO_HEAD_MARKER,
} from './seo';

const template = `<html><head>\n    ${SEO_HEAD_MARKER}\n    <script>var theme = 'dark';</script>\n  </head></html>`;

/** Полная валидная запись проекта для тестов чтения `projects.json`. */
const validProject = {
  id: 15,
  title: 'React Landing',
  skills: 'React',
  section: 'project',
  img: 'projects/15.webp',
  bigImg: 'projects/15-big.webp',
  bigImgSmall: 'projects/15-big-sm.webp',
  background: 'rgb(0, 219, 255)',
  gitHubLink: 'https://github.com/Michael3468/bank-modern',
  liveDemo: 'https://bank-modern-rhccoder.vercel.app/',
};

/**
 * Создаёт в корне проекта пустые файлы изображений, на которые ссылается запись.
 * Нужно, чтобы build-time проверка наличия файлов проходила в тестах без реального
 * каталога ассетов.
 *
 * @param root - Корень проекта.
 * @param project - Запись с полями `img`, `bigImg`, `bigImgSmall`.
 */
const writeProjectImages = (root: string, project: typeof validProject): void => {
  for (const file of [project.img, project.bigImg, project.bigImgSmall]) {
    const imageFile = path.join(root, PROJECTS_IMAGES_DIR, file);
    fs.mkdirSync(path.dirname(imageFile), { recursive: true });
    fs.writeFileSync(imageFile, '');
  }
};

/**
 * Вызывает хук плагина Vite/Rollup независимо от формы записи. Хук может быть как
 * функцией, так и объектом `{ handler: fn }` (тип `ObjectHook<T>`), поэтому обращение
 * к нему напрямую (например, `plugin.configResolved(...)`) не компилируется — TS2349.
 * Контекст `this` внутри хуков seo-плагина не используется (они работают с замыканиями),
 * но передаётся для корректности.
 *
 * @param hook хук плагина (функция или объект `{ handler }`);
 * @param thisArg значение `this` для вызова хука;
 * @param args аргументы хука.
 */
const callPluginHook = (
  hook: ((...args: never[]) => unknown) | { handler?: (...args: never[]) => unknown } | undefined,
  thisArg: unknown,
  ...args: unknown[]
): void => {
  const handler = typeof hook === 'function' ? hook : hook?.handler;
  handler?.apply(thisArg, args as never[]);
};

/**
 * Тесты подстановки мета-тегов в шаблон index.html.
 */
describe('renderHead', () => {
  /**
   * Проверяет, что маркер заменяется на title, description, canonical, Open Graph
   * и Twitter Cards страницы, включая абсолютный URL картинки-превью.
   */
  it('replaces the marker with the page meta tags', () => {
    const html = renderHead(template, {
      path: '/projects',
      title: 'Projects — Portfolio',
      description: 'List of projects',
    });

    expect(html).not.toContain(SEO_HEAD_MARKER);
    expect(html).toContain('<title>Projects — Portfolio</title>');
    expect(html).toContain('<meta name="description" content="List of projects" />');
    expect(html).toContain('<meta name="robots" content="index, follow" />');
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/projects" />`);
    expect(html).toContain(`<meta property="og:url" content="${SITE_URL}/projects" />`);
    expect(html).toContain('<meta property="og:type" content="website" />');
    expect(html).toContain(`<meta property="og:image" content="${SITE_URL}${OG_IMAGE.path}" />`);
    expect(html).toContain(`<meta property="og:image:width" content="${OG_IMAGE.width}" />`);
    expect(html).toContain(`<meta property="og:image:height" content="${OG_IMAGE.height}" />`);
    expect(html).toContain(`<meta property="og:image:type" content="${OG_IMAGE.type}" />`);
    expect(html).toContain(`<meta property="og:image:alt" content="${OG_IMAGE.alt}" />`);
    expect(html).toContain(`<meta name="twitter:card" content="${TWITTER_CARD}" />`);
    expect(html).toContain('<meta name="twitter:title" content="Projects — Portfolio" />');
    expect(html).toContain('<meta name="twitter:description" content="List of projects" />');
    expect(html).toContain(`<meta name="twitter:image" content="${SITE_URL}${OG_IMAGE.path}" />`);
    expect(html).toContain(`<meta name="twitter:image:alt" content="${OG_IMAGE.alt}" />`);
    expect(html).toContain('<script type="application/ld+json">');
    const jsonLd = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+)<\/script>/)?.[1] ?? '',
    ) as { readonly '@graph': readonly { readonly '@type': string }[] };
    expect(jsonLd['@graph'].map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['Person', 'WebSite', 'CollectionPage', 'BreadcrumbList']),
    );
  });

  /**
   * Проверяет, что переданный адрес сайта используется для canonical, og:url
   * и абсолютных URL картинки-превью.
   */
  it('uses the provided site URL for canonical and og:url', () => {
    const html = renderHead(
      template,
      { path: '/projects', title: 'Projects — Portfolio', description: 'List' },
      'https://staging.example.test',
    );

    expect(html).toContain('<link rel="canonical" href="https://staging.example.test/projects" />');
    expect(html).toContain(
      '<meta property="og:url" content="https://staging.example.test/projects" />',
    );
    expect(html).toContain(
      `<meta property="og:image" content="https://staging.example.test${OG_IMAGE.path}" />`,
    );
    expect(html).toContain(
      `<meta name="twitter:image" content="https://staging.example.test${OG_IMAGE.path}" />`,
    );
  });

  /**
   * Проверяет экранирование двойных и одинарной кавычек, амперсанда
   * и угловых скобок в атрибутах.
   */
  it('escapes special characters in attribute values', () => {
    const html = renderHead(template, {
      path: '/',
      title: 'A "quoted" <tag>',
      description: "Tom & Jerry's",
    });

    expect(html).toContain('content="Tom &amp; Jerry&#39;s"');
    expect(html).toContain('<title>A &quot;quoted&quot; &lt;tag&gt;</title>');
  });

  /**
   * Проверяет, что для страницы с noindex выставляется запрет индексации.
   */
  it('marks noindex pages as noindex, nofollow', () => {
    const html = renderHead(template, {
      path: '/contacts',
      title: 'Contacts',
      description: 'Contacts',
      noindex: true,
    });

    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  });

  /**
   * Проверяет, что при `canonical: false` тег canonical не выводится (страница 404).
   */
  it('omits canonical when the page disables it', () => {
    const html = renderHead(template, NOT_FOUND_PAGE);

    expect(html).not.toContain('rel="canonical"');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(html).not.toContain('application/ld+json');
  });

  /**
   * Проверяет, что без `noindex` и при `canonical: false` JSON-LD тоже не выводится.
   */
  it('omits JSON-LD when canonical is disabled', () => {
    const html = renderHead(template, {
      path: '/',
      title: 'Title',
      description: 'Description',
      canonical: false,
    });

    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain('application/ld+json');
  });

  /**
   * Проверяет, что для страницы с явным JSON-LD (проект) выводится её разметка,
   * а для пути без структурированных данных тег не добавляется.
   */
  it('renders explicit JSON-LD and skips it for pages without structured data', () => {
    const projectHtml = renderHead(template, {
      path: '/project/15',
      title: 'React Landing — Portfolio',
      description: 'Skills: React',
      ogType: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [{ '@type': 'CreativeWork', name: 'React Landing' }],
      },
    });

    expect(projectHtml).toContain('<meta property="og:type" content="article" />');
    expect(projectHtml).toContain(
      '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"CreativeWork","name":"React Landing"}]}</script>',
    );

    const plainHtml = renderHead(template, {
      path: '/unknown',
      title: 'Unknown',
      description: 'No structured data',
    });

    expect(plainHtml).not.toContain('application/ld+json');
  });

  /**
   * Проверяет, что XSS-полезная нагрузка в title/description/JSON-LD остаётся
   * экранированным текстом и не создаёт исполняемый HTML.
   */
  it('escapes XSS payloads in HTML and JSON-LD', () => {
    const payload = '</script><script>alert(1)</script>"><img src=x onerror=alert(1)>';
    const html = renderHead(template, {
      path: '/project/15',
      title: payload,
      description: `Skills: ${payload}`,
      ogType: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [{ '@type': 'CreativeWork', name: payload }],
      },
    });

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;/script&gt;');
    expect(html).toContain('\\u003c/script>');
  });

  /**
   * Проверяет, что шаблон без маркера вызывает ошибку, а не собирается молча без тегов.
   */
  it('throws when the template has no marker', () => {
    expect(() => renderHead('<html></html>', { path: '/', title: 't', description: 'd' })).toThrow(
      SEO_HEAD_MARKER,
    );
  });
});

/**
 * Тесты генерации страниц проектов.
 */
describe('buildProjectPages', () => {
  /**
   * Проверяет, что для каждого проекта создаётся страница `/project/:id`
   * с заголовком и описанием на основе его данных.
   */
  it('builds a page for every project', () => {
    const pages = buildProjectPages([
      {
        id: 15,
        title: 'React Landing',
        skills: 'React, Vite',
        updatedAt: '2026-11-01',
      },
      { id: 29, title: 'Another Project', skills: 'TypeScript' },
    ]);

    expect(pages).toEqual([
      {
        path: '/project/15',
        title: 'React Landing — Portfolio',
        description: 'Skills: React, Vite',
        ogType: 'article',
        lastmod: '2026-11-01',
      },
      {
        path: '/project/29',
        title: 'Another Project — Portfolio',
        description: 'Skills: TypeScript',
        ogType: 'article',
      },
    ]);
  });
});

/**
 * Тесты генерации robots.txt.
 */
describe('renderRobots', () => {
  /**
   * Проверяет, что robots.txt разрешает обход всем агентам и указывает на sitemap.
   */
  it('renders robots.txt with the sitemap pointer', () => {
    expect(renderRobots()).toBe(`User-agent: *\nDisallow:\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  });

  /**
   * Проверяет, что robots.txt использует переданный адрес сайта.
   */
  it('uses the provided site URL', () => {
    expect(renderRobots('https://staging.example.test')).toBe(
      'User-agent: *\nDisallow:\n\nSitemap: https://staging.example.test/sitemap.xml\n',
    );
  });
});

/**
 * Тесты чтения данных проектов из JSON.
 */
describe('readProjects', () => {
  /** Корень временного каталога текущего теста. */
  let tempRoot = '';

  afterEach(() => {
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true });
      tempRoot = '';
    }
  });

  /**
   * Создаёт временный `projects.json` и возвращает корень проекта.
   *
   * @param data - Содержимое JSON-файла.
   * @returns Путь к временному корню.
   */
  const writeProjects = (data: unknown): string => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-projects-'));
    const file = path.join(tempRoot, PROJECTS_DATA_PATH);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
    return tempRoot;
  };

  /**
   * Проверяет, что из JSON берутся только нужные для страницы поля.
   */
  it('reads id, title, skills and links from the project data', () => {
    const root = writeProjects([{ ...validProject, extra: true }]);
    writeProjectImages(root, validProject);

    expect(readProjects(root)).toEqual([
      {
        id: 15,
        title: 'React Landing',
        skills: 'React',
        gitHubLink: 'https://github.com/Michael3468/bank-modern',
        liveDemo: 'https://bank-modern-rhccoder.vercel.app/',
      },
    ]);
  });

  /**
   * Проверяет, что ссылки GitHub и Live Demo и дата обновления читаются из JSON.
   */
  it('reads project links and updatedAt when present', () => {
    const root = writeProjects([{ ...validProject, updatedAt: '2026-11-01' }]);
    writeProjectImages(root, validProject);

    expect(readProjects(root)).toEqual([
      {
        id: 15,
        title: 'React Landing',
        skills: 'React',
        gitHubLink: 'https://github.com/Michael3468/bank-modern',
        liveDemo: 'https://bank-modern-rhccoder.vercel.app/',
        updatedAt: '2026-11-01',
      },
    ]);
  });

  /**
   * Проверяет, что отсутствующий файл `img`, проходящий по шаблону пути, роняет
   * сборку с понятным сообщением, а не даёт битую картинку в браузере.
   */
  it('throws when an image file is missing', () => {
    const root = writeProjects([{ ...validProject, img: 'projects/999.webp' }]);
    writeProjectImages(root, validProject);

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(
      `${PROJECTS_DATA_PATH}: image file not found for img at index 0: ${PROJECTS_IMAGES_DIR}/projects/999.webp`,
    );
  });

  /**
   * Проверяет, что проверяются все три поля изображений, а не только `img`.
   */
  it('throws when the bigImgSmall file is missing', () => {
    const root = writeProjects([{ ...validProject, bigImgSmall: 'projects/999-big-sm.webp' }]);
    writeProjectImages(root, validProject);

    expect(() => readProjects(root)).toThrow(
      `${PROJECTS_DATA_PATH}: image file not found for bigImgSmall at index 0: ${PROJECTS_IMAGES_DIR}/projects/999-big-sm.webp`,
    );
  });

  /**
   * Проверяет, что нестроковая ссылка проекта вызывает `TypeError`.
   */
  it('throws a TypeError when a project link is invalid', () => {
    const root = writeProjects([{ ...validProject, gitHubLink: 42 }]);

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(
      `${PROJECTS_DATA_PATH}: invalid gitHubLink at index 0`,
    );
  });

  /**
   * Проверяет, что `javascript:`-ссылка в данных отклоняется на сборке.
   */
  it('throws when a project link uses an unsafe scheme', () => {
    const root = writeProjects([{ ...validProject, liveDemo: 'javascript:alert(1)' }]);

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH}: invalid liveDemo at index 0`);
  });

  /**
   * Проверяет, что нестроковое Live Demo также вызывает `TypeError`.
   */
  it('throws a TypeError when liveDemo is invalid', () => {
    const root = writeProjects([{ ...validProject, liveDemo: false }]);

    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH}: invalid liveDemo at index 0`);
  });

  /**
   * Проверяет, что неверный формат даты обновления проекта вызывает `TypeError`.
   */
  it('throws a TypeError when updatedAt is not an ISO date', () => {
    const root = writeProjects([{ ...validProject, updatedAt: '01.11.2026' }]);

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH}: invalid updatedAt at index 0`);
  });

  /**
   * Проверяет, что нестроковое значение даты обновления также вызывает `TypeError`.
   */
  it('throws a TypeError when updatedAt is not a string', () => {
    const root = writeProjects([{ ...validProject, updatedAt: 20261101 }]);

    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH}: invalid updatedAt at index 0`);
  });

  /**
   * Проверяет, что не-массив в JSON вызывает понятный `TypeError`.
   */
  it('throws a TypeError when the file does not contain an array', () => {
    const root = writeProjects({ id: 15 });

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH} must contain an array`);
  });

  /**
   * Проверяет, что запись с неверным обязательным полем вызывает `TypeError` с полем и индексом.
   */
  it('throws a TypeError when a project has invalid fields', () => {
    const root = writeProjects([{ ...validProject, id: '15' }]);

    expect(() => readProjects(root)).toThrow(TypeError);
    expect(() => readProjects(root)).toThrow(`${PROJECTS_DATA_PATH}: invalid id at index 0`);
  });
});

/**
 * Тесты генерации fallback-правил хостинга.
 */
describe('renderRedirects', () => {
  /**
   * Проверяет, что все неизвестные маршруты получают статическую 404-страницу
   * с кодом ответа 404, а не подменяются главной.
   */
  it('renders a 404 fallback for static hosts', () => {
    expect(renderRedirects()).toBe('/* /404.html 404\n');
  });
});

/**
 * Тесты security-заголовков для статических хостингов (Netlify, Cloudflare Pages).
 */
describe('renderHeaders', () => {
  /**
   * Проверяет, что хеш inline-скрипта темы считается в формате `sha256-<base64>`
   * по точному содержимому между тегами script.
   */
  it('hashes the inline theme script from index.html', () => {
    expect(getThemeScriptHash(template)).toBe(
      'sha256-RwJq5VGO+EO2AykZLsFY/eJCKWwYYE6Bu7msSfSyn1k=',
    );
  });

  /**
   * Проверяет, что шаблон без inline-скрипта темы роняет сборку, а не даёт
   * CSP без хеша.
   */
  it('throws when the theme script is missing', () => {
    expect(() => getThemeScriptHash('<html></html>')).toThrow(
      'index.html must contain inline theme script',
    );
  });

  /**
   * Проверяет, что `_headers` содержит блок `/*` и все security-заголовки
   * с актуальным хешем inline-скрипта темы.
   */
  it('renders _headers for Netlify and Cloudflare Pages', () => {
    const headers = renderHeaders(template);

    expect(headers.startsWith('/*\n')).toBe(true);
    for (const [name, value] of buildSecurityHeaders(getThemeScriptHash(template))) {
      expect(headers).toContain(`  ${name}: ${value}\n`);
    }
    expect(headers).toContain(
      "  Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-RwJq5VGO+EO2AykZLsFY/eJCKWwYYE6Bu7msSfSyn1k=';",
    );
    expect(headers).toContain(
      '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n',
    );
    expect(headers).toContain('  Cross-Origin-Opener-Policy: same-origin\n');
    expect(headers).toContain('  Cross-Origin-Resource-Policy: same-origin\n');
  });

  /**
   * Проверяет, что CSP собирается из переданного хеша и содержит все директивы.
   */
  it('builds CSP with the provided script hash', () => {
    const csp = buildContentSecurityPolicy('sha256-test');

    expect(csp).toBe(
      "default-src 'self'; script-src 'self' 'sha256-test'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; manifest-src 'self'; media-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('fonts.gstatic.com');
    expect(csp).not.toContain('unsafe-inline');
  });
});

/**
 * Тесты генерации sitemap.xml.
 */
describe('renderSitemap', () => {
  /**
   * Проверяет, что sitemap.xml содержит XML-заголовок и URL каждой индексируемой страницы.
   */
  it('renders sitemap.xml with every indexable page URL', () => {
    const sitemap = renderSitemap();

    expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemap).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    for (const page of INDEXABLE_PAGES) {
      expect(sitemap).toContain(`<loc>${SITE_URL}${page.path}</loc>`);
    }
    expect(sitemap).not.toContain(`<loc>${SITE_URL}/contacts</loc>`);
  });

  /**
   * Проверяет, что для страниц с явной датой выводится `<lastmod>`,
   * а для страниц без даты тег не добавляется.
   */
  it('renders lastmod only for pages with an explicit date', () => {
    const sitemap = renderSitemap([
      { path: '/', title: 'Home', description: 'Home', lastmod: '2026-12-23' },
      { path: '/projects', title: 'Projects', description: 'Projects' },
    ]);

    expect(sitemap).toContain(`<loc>${SITE_URL}/</loc>\n    <lastmod>2026-12-23</lastmod>`);
    expect(sitemap).toContain(`<loc>${SITE_URL}/projects</loc>\n  </url>`);
    expect(sitemap).not.toContain(`<loc>${SITE_URL}/projects</loc>\n    <lastmod>`);
    expect(sitemap.match(/<lastmod>/g)).toHaveLength(1);
  });

  /**
   * Проверяет, что в sitemap можно добавить страницы проектов с их датами обновления.
   */
  it('includes project pages passed by the plugin with their lastmod', () => {
    const projectPages = buildProjectPages([
      { id: 15, title: 'React Landing', skills: 'React', updatedAt: '2026-11-01' },
    ]);
    const sitemap = renderSitemap([...INDEXABLE_PAGES, ...projectPages]);

    expect(sitemap).toContain(
      `<loc>${SITE_URL}/project/15</loc>\n    <lastmod>2026-11-01</lastmod>`,
    );
  });

  /**
   * Проверяет, что sitemap использует переданный адрес сайта.
   */
  it('uses the provided site URL', () => {
    const sitemap = renderSitemap(INDEXABLE_PAGES, 'https://staging.example.test');

    expect(sitemap).toContain('<loc>https://staging.example.test/projects</loc>');
    expect(sitemap).not.toContain(SITE_URL);
  });
});

/**
 * Тесты плагина целиком: запись файлов в каталог сборки в closeBundle.
 * Выполняется во временном каталоге, чтобы не трогать реальный dist/.
 */
describe('seoPlugin closeBundle', () => {
  /** Корень временного каталога текущего теста (создаётся в каждом тесте). */
  let tempRoot = '';

  afterEach(() => {
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true });
      tempRoot = '';
    }
  });

  /**
   * Проверяет, что после сборки в outDir появляются index.html каждой статической
   * страницы и каждого проекта (с мета-тегами вместо маркера), 404.html,
   * _redirects, robots.txt и sitemap.xml.
   */
  it('writes per-page index.html, project pages, fallbacks, robots.txt and sitemap.xml', () => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-plugin-'));
    const outDir = path.join(tempRoot, 'dist');
    fs.mkdirSync(outDir);
    fs.writeFileSync(path.join(outDir, 'index.html'), template);

    const projectsDir = path.join(tempRoot, path.dirname(PROJECTS_DATA_PATH));
    fs.mkdirSync(projectsDir, { recursive: true });
    fs.writeFileSync(
      path.join(tempRoot, PROJECTS_DATA_PATH),
      JSON.stringify([{ ...validProject, skills: 'React, Vite', updatedAt: '2026-11-01' }]),
    );
    writeProjectImages(tempRoot, validProject);

    const plugin = seoPlugin();
    // Хуки вызываются через callPluginHook: тип ObjectHook<T> не является вызываемым
    // напрямую, так как хук может быть записан и как объект `{ handler: fn }`.
    callPluginHook(plugin.configResolved, plugin, {
      root: tempRoot,
      build: { outDir: 'dist' },
    } as unknown as ResolvedConfig);
    callPluginHook(plugin.closeBundle, plugin);

    // Для каждой статической страницы создан свой index.html с мета-тегами
    for (const page of STATIC_PAGES) {
      const html = fs.readFileSync(path.join(outDir, page.path, 'index.html'), 'utf8');
      expect(html).not.toContain(SEO_HEAD_MARKER);
      expect(html).toContain(`<title>${page.title}</title>`);
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${page.path}" />`);
      expect(html).toContain('<meta property="og:type" content="website" />');
    }

    // Главная и список проектов содержат JSON-LD, контакты — нет.
    const homeHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
    expect(homeHtml).toContain('"@type":"Person"');
    expect(homeHtml).toContain('"@type":"WebSite"');
    const projectsHtml = fs.readFileSync(path.join(outDir, 'projects', 'index.html'), 'utf8');
    expect(projectsHtml).toContain('"@type":"CollectionPage"');
    expect(projectsHtml).toContain('"@type":"BreadcrumbList"');

    // Страница контактов закрыта от индексации
    const contactsHtml = fs.readFileSync(path.join(outDir, 'contacts', 'index.html'), 'utf8');
    expect(contactsHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(contactsHtml).not.toContain('application/ld+json');

    // Страница проекта сгенерирована как отдельный статический HTML
    const projectHtml = fs.readFileSync(path.join(outDir, 'project', '15', 'index.html'), 'utf8');
    expect(projectHtml).toContain('<title>React Landing — Portfolio</title>');
    expect(projectHtml).toContain(`<link rel="canonical" href="${SITE_URL}/project/15" />`);
    expect(projectHtml).toContain('<meta property="og:type" content="article" />');
    expect(projectHtml).toContain(
      `<meta property="og:image" content="${SITE_URL}${OG_IMAGE.path}" />`,
    );
    expect(projectHtml).toContain('"@type":"CreativeWork"');
    expect(projectHtml).toContain('"@type":"BreadcrumbList"');
    expect(projectHtml).toContain('"name":"React Landing"');

    // 404.html и fallback для Netlify / Cloudflare Pages
    const notFoundHtml = fs.readFileSync(path.join(outDir, '404.html'), 'utf8');
    expect(notFoundHtml).toContain('<title>404 — Portfolio</title>');
    expect(notFoundHtml).not.toContain('rel="canonical"');
    expect(fs.readFileSync(path.join(outDir, '_redirects'), 'utf8')).toBe(renderRedirects());
    expect(fs.readFileSync(path.join(outDir, '_headers'), 'utf8')).toBe(renderHeaders(template));

    expect(fs.readFileSync(path.join(outDir, 'robots.txt'), 'utf8')).toBe(renderRobots());
    const sitemap = fs.readFileSync(path.join(outDir, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<loc>${SITE_URL}/project/15</loc>`);
    expect(sitemap).toContain('<lastmod>2026-11-01</lastmod>');
    expect(sitemap).toBe(
      renderSitemap([
        ...INDEXABLE_PAGES,
        ...buildProjectPages([
          { id: 15, title: 'React Landing', skills: 'React, Vite', updatedAt: '2026-11-01' },
        ]),
      ]),
    );
  });
});
