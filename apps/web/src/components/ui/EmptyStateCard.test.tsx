// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EmptyStateCard from './EmptyStateCard';
import type { RetroView } from './RetroSkeleton';

afterEach(cleanup);

const views: RetroView[] = ['map', 'eats', 'profile', 'leaderboard'];

describe('EmptyStateCard (RTL)', () => {
  it.each(views)('renders preset title, copy, and working action button for %s', async (view) => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(<EmptyStateCard view={view} onAction={onAction} />);

    const region = screen.getByRole('region');
    expect(region).toHaveClass('nes-container', 'retro-card', 'retro-empty');

    const button = screen.getByRole('button');
    await user.click(button);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits the action button when onAction is not provided', () => {
    render(<EmptyStateCard view="leaderboard" />);
    expect(screen.getByRole('heading', { name: 'No rankings this week' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('allows overriding preset title, description, and actionLabel', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <EmptyStateCard
        view="eats"
        title="Kitchen closed"
        description="Check back after 6 PM."
        actionLabel="Show all spots"
        onAction={onAction}
      />,
    );

    expect(screen.getByRole('region', { name: 'Kitchen closed' })).toBeInTheDocument();
    expect(screen.getByText('Check back after 6 PM.')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'Show all spots' });
    button.focus();
    await user.keyboard(' ');
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('supports custom non-preset content', () => {
    render(
      <EmptyStateCard
        icon={<span data-testid="custom-icon">!</span>}
        title="Offline"
        description="Reconnect to sync quests."
        className="mt-4"
      />,
    );

    const region = screen.getByRole('region', { name: 'Offline' });
    expect(region).toHaveClass('mt-4');
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    expect(screen.getByText('Reconnect to sync quests.')).toBeInTheDocument();
  });
});
