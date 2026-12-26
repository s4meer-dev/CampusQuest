// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StarRating from './StarRating';

afterEach(cleanup);

describe('StarRating', () => {
  it('renders an accessible read-only rating image when readOnly or onChange is omitted', () => {
    const { rerender } = render(<StarRating value={3.5} readOnly />);
    expect(screen.getByRole('img', { name: '3.5 out of 5 stars' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();

    rerender(<StarRating value={4} />);
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
  });

  it('clamps out-of-range and non-finite rating values safely', () => {
    const { rerender } = render(<StarRating value={-3} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeInTheDocument();

    rerender(<StarRating value={9} readOnly />);
    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeInTheDocument();

    rerender(<StarRating value={Number.NaN} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeInTheDocument();

    rerender(<StarRating value={Number.POSITIVE_INFINITY} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeInTheDocument();
  });

  it('renders interactive radio buttons, marks current rating, and emits onChange on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<StarRating value={2} onChange={onChange} />);

    expect(screen.getByRole('radiogroup', { name: 'Your rating' })).toBeInTheDocument();
    const star2 = screen.getByRole('radio', { name: 'Rate 2 out of 5 stars' });
    const star4 = screen.getByRole('radio', { name: 'Rate 4 out of 5 stars' });
    expect(star2).toBeChecked();
    expect(star4).not.toBeChecked();

    await user.click(star4);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('supports keyboard navigation across star options', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function ControlledRating() {
      const [val, setVal] = useState(2);
      return (
        <StarRating
          value={val}
          onChange={(next) => {
            setVal(next);
            onChange(next);
          }}
        />
      );
    }

    render(<ControlledRating />);
    const star2 = screen.getByRole('radio', { name: 'Rate 2 out of 5 stars' });
    const star3 = screen.getByRole('radio', { name: 'Rate 3 out of 5 stars' });
    star2.focus();

    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(star3).toBeChecked();

    await user.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(star2).toBeChecked();

    await user.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('radio', { name: 'Rate 1 out of 5 stars' })).toBeChecked();
  });

  it('updates visual star fill on mouse hover and resets on pointer leave or keydown', () => {
    const onChange = vi.fn();
    const { container } = render(<StarRating value={1} onChange={onChange} size="lg" />);

    const getFillWidths = () =>
      Array.from(container.querySelectorAll('rect')).map((rect) => rect.getAttribute('width'));

    expect(getFillWidths()).toEqual(['18', '0', '0', '0', '0']);

    const fourthLabel = container.querySelectorAll('label')[3]!;
    fireEvent.pointerEnter(fourthLabel, { pointerType: 'mouse' });
    expect(getFillWidths()).toEqual(['18', '18', '18', '18', '0']);

    const group = screen.getByRole('radiogroup', { name: 'Your rating' });
    fireEvent.pointerLeave(group);
    expect(getFillWidths()).toEqual(['18', '0', '0', '0', '0']);

    fireEvent.pointerEnter(fourthLabel, { pointerType: 'mouse' });
    expect(getFillWidths()).toEqual(['18', '18', '18', '18', '0']);
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    expect(getFillWidths()).toEqual(['18', '0', '0', '0', '0']);
    expect(onChange).not.toHaveBeenCalled();

    const firstSvg = container.querySelector('svg');
    expect(firstSvg).toHaveAttribute('width', '36');
    expect(firstSvg).toHaveAttribute('height', '36');
  });
});
