// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces, type Place } from '../../lib/mockPlaces';
import PlaceCard, { PlaceBadges } from './PlaceCard';

afterEach(cleanup);

function getPlace(slug: string): Place {
  const found = mockPlaces.find((p) => p.slug === slug);
  if (!found) throw new Error(`Missing place: ${slug}`);
  return found;
}

describe('PlaceBadges', () => {
  it('renders category and status badge for open, closed, and unlisted spots', () => {
    const canteen = getPlace('bh1-nescafe-night-canteen');
    const chai = getPlace('jhalwa-chauraha-chai-corner');
    const library = getPlace('iiita-central-library-night-room');

    const { rerender } = render(<PlaceBadges place={canteen} />);
    expect(screen.getByText('food')).toBeInTheDocument();
    expect(screen.getByText('Open')).toHaveClass('text-open-green');

    rerender(
      <PlaceBadges
        place={{ ...chai, hours: [{ dayOfWeek: 1, openTime: '06:30', closeTime: '18:00' }] }}
      />,
    );
    expect(screen.getByText('Closed')).toHaveClass('text-closed-red');

    rerender(<PlaceBadges place={{ ...library, hours: [] }} />);
    expect(screen.getByText('Hours unlisted')).toHaveClass('text-muted');
  });
});

describe('PlaceCard', () => {
  it('displays place details and price range and invokes onSelect on click or Enter', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const canteen = getPlace('bh1-nescafe-night-canteen');

    render(<PlaceCard place={canteen} onSelect={onSelect} />);

    const cardButton = screen.getByRole('button', { name: /BH-1 Nescafe & Night Canteen/i });
    expect(cardButton).toHaveAttribute('aria-haspopup', 'dialog');
    expect(cardButton).toHaveAttribute('data-place-category', 'food');
    expect(screen.getByText('Boys Hostel Zone')).toBeInTheDocument();
    expect(screen.getByText('₹30–₹50')).toBeInTheDocument();

    await user.click(cardButton);
    expect(onSelect).toHaveBeenCalledTimes(1);

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });
});
