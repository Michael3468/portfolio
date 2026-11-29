import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import App from './App';
import { projectsList } from './shared/constants/projects';
import { THEME_COLORS } from './shared/constants/seo';
import { useDarkModeStore } from './store/darkModeStore';

describe('App', () => {
  afterEach(() => {
    window.history.pushState({}, '', '/');
    // Стор общий для приложения: сбрасываем тему внутри act, чтобы не
    // получать предупреждение об обновлении ещё смонтированных компонентов.
    act(() => {
      useDarkModeStore.setState({ darkMode: 'dark' });
    });
  });

  it('renders navigation and pages', () => {
    render(<App />);

    expect(screen.getByText(/Portfolio/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Home/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Projects/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Contacts/i })).toBeInTheDocument();
  });

  it('renders the 404 page for an unknown route', async () => {
    window.history.pushState({}, '', '/this-page-does-not-exist');
    render(<App />);

    expect(await screen.findByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toBeInTheDocument();
  });

  /**
   * Проверяет, что ленивые страницы загружаются по своим маршрутам:
   * после загрузки чанков рендерятся список проектов, страница проекта и контакты.
   */
  it('lazily loads the projects, project details and contacts pages', async () => {
    // Страница списка проектов
    window.history.pushState({}, '', '/projects');
    const projectsView = render(<App />);
    const sectionHeadings = await projectsView.findAllByRole('heading', { level: 2 });
    expect(sectionHeadings[0]).toHaveTextContent('PROJECTS');
    projectsView.unmount();

    // Детальная страница проекта с заголовком из данных
    window.history.pushState({}, '', `/project/${projectsList[0].id}`);
    const projectView = render(<App />);
    const projectTitle = await projectView.findByRole('heading', { level: 1 });
    expect(projectTitle).toHaveTextContent(projectsList[0].title);
    projectView.unmount();

    // Страница контактов с секциями Telegram и Email
    window.history.pushState({}, '', '/contacts');
    const contactsView = render(<App />);
    expect(
      await contactsView.findByRole('heading', { level: 2, name: /^Telegram/ }),
    ).toBeInTheDocument();
    expect(contactsView.getByRole('heading', { level: 2, name: /^Email/ })).toBeInTheDocument();
  });

  /**
   * Проверяет, что цвет адресной строки (`meta[name="theme-color"]`)
   * обновляется при смене темы.
   */
  it('updates the theme-color meta tag when the theme changes', () => {
    useDarkModeStore.setState({ darkMode: 'dark' });
    render(<App />);

    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      THEME_COLORS.dark,
    );

    act(() => {
      useDarkModeStore.setState({ darkMode: 'light' });
    });

    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      THEME_COLORS.light,
    );
  });
});
