// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function renderToggle(stored?: string) {
  vi.stubGlobal('localStorage', { getItem: () => stored ?? null, setItem: () => {} });
  vi.resetModules();
  const { default: MuteToggle } = await import('./MuteToggle');
  return renderToStaticMarkup(<MuteToggle />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('MuteToggle', () => {
  it('shows the sound-on state by default', async () => {
    const html = await renderToggle();
    expect(html).toContain('aria-label="Mute sound effects"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('title="Mute sound"');
  });

  it('shows the muted state saved from an earlier visit', async () => {
    const html = await renderToggle('true');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('title="Turn sound on"');
  });

  it('toggles mute state, persists preference, and plays click only when unmuting', async () => {
    const user = userEvent.setup();
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => void store.set(key, val),
    });

    const playMock = vi.fn();
    const muteMock = vi.fn();
    vi.doMock('howler', () => ({
      Howl: class {
        play = playMock;
      },
      Howler: { mute: muteMock },
    }));

    vi.resetModules();
    const { default: MuteToggle } = await import('./MuteToggle');
    render(<MuteToggle />);

    const button = screen.getByRole('button', { name: 'Mute sound effects' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('title', 'Mute sound');

    // Muting should not trigger click sound.
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('title', 'Turn sound on');
    expect(store.get('campusquest-muted')).toBe('true');
    expect(playMock).not.toHaveBeenCalled();

    // Unmuting via keyboard plays a confirmation click.
    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('title', 'Mute sound');
    expect(store.get('campusquest-muted')).toBe('false');
    expect(playMock).toHaveBeenCalledTimes(1);
  });
});
