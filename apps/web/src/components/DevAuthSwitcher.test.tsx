// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevAuthSwitcher from './DevAuthSwitcher';

afterEach(cleanup);

describe('DevAuthSwitcher', () => {
  it('renders Student and Moderator buttons with accurate aria-pressed state', () => {
    const { rerender } = render(
      <DevAuthSwitcher role={null} busy={false} onRoleChange={vi.fn()} />,
    );

    const group = screen.getByRole('group', { name: 'Development authentication' });
    const student = screen.getByRole('button', { name: 'Student' });
    const mod = screen.getByRole('button', { name: 'Moderator' });

    expect(group).toHaveAttribute('aria-busy', 'false');
    expect(student).toHaveAttribute('aria-pressed', 'false');
    expect(mod).toHaveAttribute('aria-pressed', 'false');

    rerender(<DevAuthSwitcher role="moderator" busy={false} onRoleChange={vi.fn()} />);
    expect(student).toHaveAttribute('aria-pressed', 'false');
    expect(mod).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onRoleChange with the chosen role on click and keyboard activation', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();

    render(<DevAuthSwitcher role="student" busy={false} onRoleChange={onRoleChange} />);

    await user.click(screen.getByRole('button', { name: 'Moderator' }));
    expect(onRoleChange).toHaveBeenCalledWith('moderator');

    screen.getByRole('button', { name: 'Student' }).focus();
    await user.keyboard('{Enter}');
    expect(onRoleChange).toHaveBeenLastCalledWith('student');
  });

  it('marks group aria-busy and prevents interactions while busy', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();

    render(<DevAuthSwitcher role="student" busy={true} onRoleChange={onRoleChange} />);

    const group = screen.getByRole('group', { name: 'Development authentication' });
    const student = screen.getByRole('button', { name: 'Student' });
    const mod = screen.getByRole('button', { name: 'Moderator' });

    expect(group).toHaveAttribute('aria-busy', 'true');
    expect(student).toBeDisabled();
    expect(mod).toBeDisabled();

    await user.click(mod);
    expect(onRoleChange).not.toHaveBeenCalled();
  });
});
