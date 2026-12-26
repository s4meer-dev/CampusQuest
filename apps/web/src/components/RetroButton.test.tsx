// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RetroButton from './RetroButton';

afterEach(cleanup);

describe('RetroButton', () => {
  it('defaults to type="button" and renders variant and custom classes', () => {
    render(
      <RetroButton variant="primary" className="w-full" aria-label="Start quest">
        Explore
      </RetroButton>,
    );

    const button = screen.getByRole('button', { name: 'Start quest' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveTextContent('Explore');
    expect(button).toHaveClass('nes-btn', 'retro-button', 'is-primary', 'w-full');
    expect(button).toBeEnabled();
  });

  it.each(['default', 'primary', 'success', 'warning', 'error'] as const)(
    'applies expected NES styling for %s variant',
    (variant) => {
      render(<RetroButton variant={variant}>Action</RetroButton>);
      const button = screen.getByRole('button', { name: 'Action' });
      if (variant === 'default') {
        expect(button).not.toHaveClass('is-default');
      } else {
        expect(button).toHaveClass(`is-${variant}`);
      }
      expect(button).not.toHaveClass('is-disabled');
      expect(button).toBeEnabled();
    },
  );

  it('invokes onClick via mouse click and keyboard Enter/Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<RetroButton onClick={onClick}>Save Spot</RetroButton>);
    const button = screen.getByRole('button', { name: 'Save Spot' });

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    await user.tab();
    // Button is already focused after click; press Enter and Space explicitly.
    button.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('blocks interactions when disabled prop or disabled variant is used', async () => {
    const user = userEvent.setup();
    const onClickA = vi.fn();
    const onClickB = vi.fn();

    render(
      <>
        <RetroButton disabled onClick={onClickA}>
          Disabled Prop
        </RetroButton>
        <RetroButton variant="disabled" onClick={onClickB}>
          Disabled Variant
        </RetroButton>
      </>,
    );

    const btnA = screen.getByRole('button', { name: 'Disabled Prop' });
    const btnB = screen.getByRole('button', { name: 'Disabled Variant' });

    expect(btnA).toBeDisabled();
    expect(btnA).toHaveClass('is-disabled');
    expect(btnB).toBeDisabled();
    expect(btnB).toHaveClass('is-disabled');

    await user.click(btnA);
    await user.click(btnB);
    expect(onClickA).not.toHaveBeenCalled();
    expect(onClickB).not.toHaveBeenCalled();
  });

  it('supports submit type and ref forwarding', () => {
    const ref = createRef<HTMLButtonElement>();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <form onSubmit={onSubmit}>
        <RetroButton ref={ref} type="submit" variant="success">
          Submit
        </RetroButton>
      </form>,
    );

    const button = screen.getByRole('button', { name: 'Submit' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'submit');
  });
});
