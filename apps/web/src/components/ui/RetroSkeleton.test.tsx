// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import RetroSkeleton, { type RetroView } from './RetroSkeleton';

afterEach(cleanup);

const views: RetroView[] = ['map', 'eats', 'profile', 'leaderboard'];

describe('RetroSkeleton (RTL)', () => {
  it.each(views)('renders accessible loading status for %s view', (view) => {
    render(<RetroSkeleton view={view} />);

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status.querySelector('.sr-only')?.textContent).toMatch(/^Loading .+…$/);
    expect(status.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });

  it('renders custom label, counts, and top-3 leaderboard rank markers', () => {
    const { container, rerender } = render(
      <RetroSkeleton view="eats" count={3} label="Fetching canteens…" className="my-loader" />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveClass('retro-skeleton', 'my-loader');
    expect(screen.getByText('Fetching canteens…')).toHaveClass('sr-only');
    expect(container.querySelectorAll('.retro-skeleton-place')).toHaveLength(3);

    rerender(<RetroSkeleton view="leaderboard" count={5} />);
    expect(container.querySelectorAll('.retro-skeleton-rank-row')).toHaveLength(5);
    expect(
      Array.from(container.querySelectorAll('[data-rank]')).map((el) =>
        el.getAttribute('data-rank'),
      ),
    ).toEqual(['1', '2', '3']);
  });
});
