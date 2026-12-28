import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ButtonIconWithLink, { type ButtonIconWithLinkProps } from './ButtonIconWithLink';

const baseProps: ButtonIconWithLinkProps = {
  buttonText: 'GitHub',
  link: 'https://github.com/example',
  img: 'icon.svg',
};

describe('ButtonIconWithLink', () => {
  it('renders a link with href, target and rel attributes', () => {
    render(<ButtonIconWithLink {...baseProps} />);

    const link = screen.getByRole('link', { name: /GitHub/i });
    expect(link).toHaveAttribute('href', 'https://github.com/example');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders the icon as decorative so the link name is only the button text', () => {
    const { container } = render(<ButtonIconWithLink {...baseProps} />);

    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', 'icon.svg');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAccessibleName('GitHub');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('renders the text without link semantics when link is not provided', () => {
    const { container } = render(<ButtonIconWithLink buttonText="GitHub" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('GitHub')).toBeInTheDocument();

    const anchor = container.querySelector('a');
    expect(anchor?.getAttribute('href')).toBeNull();
    expect(anchor?.getAttribute('target')).toBeNull();
  });

  it('renders without a border when border is set to 0', () => {
    render(<ButtonIconWithLink {...baseProps} border={0} />);

    const link = screen.getByRole('link', { name: /GitHub/i });
    // jsdom не раскладывает shorthand border в computed style,
    // поэтому проверяем longhand-свойство borderStyle
    expect(link).toHaveStyle({ borderStyle: 'none' });
  });

  it('renders the icon only when img is provided', () => {
    const { container } = render(<ButtonIconWithLink buttonText="GitHub" />);

    expect(container.querySelector('img')).toBeNull();
  });

  it('merges custom style, imgStyle and buttonTextStyle with the defaults', () => {
    const { container } = render(
      <ButtonIconWithLink
        {...baseProps}
        style={{ marginBottom: '0.625rem', width: '100%' }}
        imgStyle={{ opacity: 0.5 }}
        buttonTextStyle={{ letterSpacing: '0.0625rem' }}
      />,
    );

    const link = screen.getByRole('link', { name: /GitHub/i });
    expect(link.style.marginBottom).toBe('0.625rem');
    expect(link.style.width).toBe('100%');

    const img = container.querySelector('img');
    expect(img).toHaveStyle({ opacity: '0.5' });

    const text = screen.getByText('GitHub');
    expect(text.style.letterSpacing).toBe('0.0625rem');
  });

  it('applies custom border, size, font, colors and shadow', () => {
    const { container } = render(
      <ButtonIconWithLink
        {...baseProps}
        border={3}
        borderType="dashed"
        borderColor="red"
        borderRadius={10}
        buttonWidth={200}
        buttonHeight={50}
        imgWidth={30}
        imgHeight={30}
        fontWeight={400}
        fontSize={16}
        fontColor="blue"
        backgroundColor="yellow"
        boxShadowColor="green"
        boxShadowBlurRadius={8}
        boxShadowSpreadRadius={3}
        boxShadowX={1}
        boxShadowY={2}
      />,
    );

    const link = screen.getByRole('link', { name: /GitHub/i });
    // jsdom не раскладывает shorthand border на longhand-свойства,
    // поэтому проверяем значение самого shorthand.
    expect(link.style.border).toContain('0.1875rem');
    expect(link.style.border).toContain('dashed');
    expect(link.style.border).toContain('red');
    expect(link.style.borderRadius).toBe('0.625rem');
    expect(link.style.width).toBe('12.5rem');
    expect(link.style.height).toBe('3.125rem');
    expect(link.style.boxShadow).toContain('green');
    expect(link.style.boxShadow).toContain('0.0625rem 0.125rem 0.5rem 0.1875rem');
    expect(link.style.background).toContain('yellow');

    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '30');
    expect(img).toHaveAttribute('height', '30');

    const text = screen.getByText('GitHub');
    // jsdom нормализует именованный цвет в rgb при чтении стиля.
    expect(text).toHaveStyle({ fontWeight: '400', color: 'rgb(0, 0, 255)' });
    expect(text.style.fontSize).toBe('1rem');
  });

  it('omits href, target and rel for an empty link', () => {
    const { container } = render(<ButtonIconWithLink buttonText="GitHub" link="" />);

    const anchor = container.querySelector('a');
    expect(anchor?.getAttribute('href')).toBeNull();
    expect(anchor?.getAttribute('target')).toBeNull();
    expect(anchor?.getAttribute('rel')).toBeNull();
  });

  it('does not render unsafe javascript: links as href', () => {
    const { container } = render(
      <ButtonIconWithLink buttonText="GitHub" link="javascript:alert(1)" />,
    );

    const anchor = container.querySelector('a');
    expect(anchor?.getAttribute('href')).toBeNull();
    expect(anchor?.getAttribute('target')).toBeNull();
    expect(anchor?.getAttribute('rel')).toBeNull();
    expect(screen.getByText('GitHub')).toBeInTheDocument();
  });

  it('does not render data: links as href', () => {
    const { container } = render(
      <ButtonIconWithLink buttonText="GitHub" link="data:text/html,<script>alert(1)</script>" />,
    );

    const anchor = container.querySelector('a');
    expect(anchor?.getAttribute('href')).toBeNull();
    expect(anchor?.getAttribute('target')).toBeNull();
    expect(anchor?.getAttribute('rel')).toBeNull();
  });
});
