// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sfxMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
}));

vi.mock('../lib/audio', () => sfxMock);

import Navbar from './Navbar';

beforeEach(() => {
  sfxMock.playSfx.mockClear();
  sfxMock.isMuted.mockReturnValue(false);
  sfxMock.setMuted.mockClear();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Navbar', () => {
  const baseProps = {
    appName: 'CampusQuest: Jhalwa Edition',
    activeTab: 'explore' as const,
    role: 'student' as const,
    onNavigate: vi.fn(),
    onRoleChange: vi.fn(),
  };

  it('renders brand title, edition subtitle, and marks the active tab', () => {
    render(<Navbar {...baseProps} activeTab="eats" />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'CampusQuestJhalwa Edition',
    );
    expect(screen.getByRole('link', { name: 'Eats' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Explore' })).not.toHaveAttribute('aria-current');
  });

  it('shows Admin navigation only for moderators', () => {
    const { rerender } = render(<Navbar {...baseProps} role="student" />);
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    rerender(<Navbar {...baseProps} role="moderator" activeTab="admin" />);
    const adminLink = screen.getByRole('link', { name: 'Admin' });
    expect(adminLink).toBeInTheDocument();
    expect(adminLink).toHaveAttribute('aria-current', 'page');
  });

  it('navigates on plain clicks and preserves default browser behavior for modifier clicks', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Navbar {...baseProps} onNavigate={onNavigate} />);

    await user.click(screen.getByRole('link', { name: 'Map' }));
    expect(onNavigate).toHaveBeenCalledWith('/map');
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');

    await user.click(screen.getByRole('link', { name: 'CampusQuest: Jhalwa Edition' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/explore');

    onNavigate.mockClear();
    const states: boolean[] = [];
    const inspectAndStopJsdomNav = (e: Event) => {
      states.push(e.defaultPrevented);
      e.preventDefault();
    };
    window.addEventListener('click', inspectAndStopJsdomNav);
    try {
      fireEvent.click(screen.getByRole('link', { name: 'Eats' }), { ctrlKey: true });
      fireEvent.click(screen.getByRole('link', { name: 'Profile' }), { metaKey: true });
    } finally {
      window.removeEventListener('click', inspectAndStopJsdomNav);
    }
    expect(states).toEqual([false, false]);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('toggles day/night theme and tolerates blocked localStorage', async () => {
    const user = userEvent.setup();
    render(<Navbar {...baseProps} />);

    const toggle = screen.getByRole('button', { name: 'Night mode' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('title', 'Switch to night');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle).toHaveAttribute('title', 'Switch to day');
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(localStorage.getItem('campusquest-theme')).toBe('night');

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('day');
  });

  it('renders DevAuthSwitcher and Logout conditionally and respects busy state', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    const onRoleChange = vi.fn();

    const { rerender } = render(
      <Navbar
        {...baseProps}
        devAuth={false}
        signedIn={false}
        onRoleChange={onRoleChange}
        onLogout={onLogout}
      />,
    );

    expect(
      screen.queryByRole('group', { name: 'Development authentication' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();

    rerender(
      <Navbar
        {...baseProps}
        devAuth={true}
        signedIn={true}
        busy={false}
        onRoleChange={onRoleChange}
        onLogout={onLogout}
      />,
    );

    expect(screen.getByRole('group', { name: 'Development authentication' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Moderator' }));
    expect(onRoleChange).toHaveBeenCalledWith('moderator');

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(onLogout).toHaveBeenCalledTimes(1);

    rerender(
      <Navbar
        {...baseProps}
        devAuth={true}
        signedIn={true}
        busy={true}
        onRoleChange={onRoleChange}
        onLogout={onLogout}
      />,
    );
    expect(screen.getByRole('button', { name: 'Logout' })).toBeDisabled();
  });
});
