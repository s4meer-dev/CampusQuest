// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import RetroCard from './RetroCard';

afterEach(cleanup);

describe('RetroCard', () => {
  it('renders a default div container with retro-card classes', () => {
    const { container } = render(<RetroCard>Quest summary</RetroCard>);
    const card = container.firstElementChild;

    expect(card?.tagName).toBe('DIV');
    expect(card).toHaveAttribute('data-variant', 'default');
    expect(card).toHaveClass('nes-container', 'retro-card');
    expect(card).toHaveTextContent('Quest summary');
  });

  it.each(['default', 'primary', 'success', 'warning', 'error'] as const)(
    'exposes data-variant="%s"',
    (variant) => {
      render(
        <RetroCard as="section" variant={variant} aria-label={`${variant} card`}>
          Body
        </RetroCard>,
      );

      const section = screen.getByRole('region', { name: `${variant} card` });
      expect(section).toHaveAttribute('data-variant', variant);
    },
  );

  it('supports semantic article elements, custom classes, and nested children', () => {
    render(
      <RetroCard as="article" variant="warning" className="p-4" aria-labelledby="card-heading">
        <h2 id="card-heading">Night Canteen</h2>
        <p>Open until 3:30 AM</p>
      </RetroCard>,
    );

    const article = screen.getByRole('article', { name: 'Night Canteen' });
    expect(article).toHaveClass('nes-container', 'retro-card', 'p-4');
    expect(screen.getByText('Open until 3:30 AM')).toBeInTheDocument();
  });
});
