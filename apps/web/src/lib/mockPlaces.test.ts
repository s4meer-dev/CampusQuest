import { createPlaceSchema } from '@campusquest/shared';
import { describe, expect, it } from 'vitest';
import {
  days,
  formatPriceRange,
  formatTime,
  getPlaceStatus,
  mockPlaces,
  sampleTimeLabel,
  type Place,
} from './mockPlaces';

function bySlug(slug: string) {
  const place = mockPlaces.find((entry) => entry.slug === slug);
  if (!place) throw new Error(`Missing place: ${slug}`);
  return place;
}

describe('mock places', () => {
  it('provides seven unique places that satisfy the shared schema', () => {
    expect(mockPlaces).toHaveLength(7);
    expect(new Set(mockPlaces.map((place) => place.slug)).size).toBe(7);
    for (const place of mockPlaces) createPlaceSchema.parse(place);
  });

  it('shows menu prices or falls back to the cost for two', () => {
    const cafe = bySlug('bh1-nescafe-night-canteen');
    expect(formatPriceRange(cafe)).toBe('₹30–₹50');
    expect(formatPriceRange({ ...cafe, items: cafe.items.slice(0, 1) })).toBe('₹45');
    expect(formatPriceRange({ ...cafe, items: [] })).toBe('₹140 for two');
    expect(formatPriceRange(bySlug('iiita-central-library-night-room'))).toBe('Free');
  });

  it('includes opening time and excludes closing time', () => {
    const chai = bySlug('jhalwa-chauraha-chai-corner');
    expect(getPlaceStatus(chai, { day: 1, time: '06:30' })).toBe('Open');
    expect(getPlaceStatus(chai, { day: 1, time: '22:00' })).toBe('Closed');
  });

  it('carries Friday hours into Saturday even without a Saturday row', () => {
    const library = bySlug('iiita-central-library-night-room');
    expect(getPlaceStatus(library, { day: 6, time: '01:59' })).toBe('Open');
    expect(getPlaceStatus(library, { day: 6, time: '02:00' })).toBe('Hours unlisted');
  });

  it('distinguishes missing hours from a full day', () => {
    const centre = bySlug('iiita-health-centre');
    expect(getPlaceStatus(centre, { day: 0, time: '23:59' })).toBe('Open');
    expect(getPlaceStatus(centre, { day: 1, time: '00:00' })).toBe('Hours unlisted');
  });
});

describe('formatPriceRange', () => {
  const basePlace = bySlug('bh1-nescafe-night-canteen');

  it('computes min and max regardless of item order (including reversed ranges)', () => {
    const reversedItems = [
      { ...basePlace.items[0]!, priceInr: 120 },
      { ...basePlace.items[1]!, priceInr: 30 },
      { ...basePlace.items[2]!, priceInr: 75 },
    ];
    expect(formatPriceRange({ ...basePlace, items: reversedItems })).toBe('₹30–₹120');
  });

  it('collapses equal prices into a single value', () => {
    const equalItems = [
      { ...basePlace.items[0]!, priceInr: 40 },
      { ...basePlace.items[1]!, priceInr: 40 },
    ];
    expect(formatPriceRange({ ...basePlace, items: equalItems })).toBe('₹40');
  });

  it('handles zero-priced / free items and zero avgCostForTwo', () => {
    const allFree = [{ ...basePlace.items[0]!, priceInr: 0 }];
    expect(formatPriceRange({ ...basePlace, items: allFree })).toBe('Free');

    const mixedFreeAndPaid = [
      { ...basePlace.items[0]!, priceInr: 0 },
      { ...basePlace.items[1]!, priceInr: 50 },
    ];
    expect(formatPriceRange({ ...basePlace, items: mixedFreeAndPaid })).toBe('₹0–₹50');
    expect(formatPriceRange({ ...basePlace, items: [], avgCostForTwo: 0 })).toBe('Free');
  });

  it('handles missing, negative, and non-finite prices safely', () => {
    const mixedInvalid = [
      { ...basePlace.items[0]!, priceInr: Number.NaN },
      { ...basePlace.items[1]!, priceInr: -20 },
      { ...basePlace.items[2]!, priceInr: 35 },
    ];
    expect(formatPriceRange({ ...basePlace, items: mixedInvalid })).toBe('₹35');

    const allInvalid = [
      { ...basePlace.items[0]!, priceInr: Number.POSITIVE_INFINITY },
      { ...basePlace.items[1]!, priceInr: -10 },
    ];
    expect(formatPriceRange({ ...basePlace, items: allInvalid, avgCostForTwo: 100 })).toBe(
      '₹100 for two',
    );
    expect(
      formatPriceRange({
        ...basePlace,
        items: undefined as unknown as Place['items'],
        avgCostForTwo: undefined as unknown as number,
      }),
    ).toBe('Price unlisted');
    expect(
      formatPriceRange({
        ...basePlace,
        items: [],
        avgCostForTwo: Number.NaN,
      }),
    ).toBe('Price unlisted');
    expect(
      formatPriceRange({
        ...basePlace,
        items: [],
        avgCostForTwo: -50,
      }),
    ).toBe('Price unlisted');
  });
});

describe('formatTime & time constants', () => {
  it.each([
    ['00:00', '12:00 AM'],
    ['00:05', '12:05 AM'],
    ['06:30', '6:30 AM'],
    ['11:59', '11:59 AM'],
    ['12:00', '12:00 PM'],
    ['13:05', '1:05 PM'],
    ['21:30', '9:30 PM'],
    ['23:59', '11:59 PM'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatTime(input)).toBe(expected);
  });

  it.each(['', '9:30', '24:00', '25:15', '12:60', 'abc', null, undefined])(
    'returns Invalid time for malformed input %j',
    (bad) => {
      expect(formatTime(bad as string)).toBe('Invalid time');
    },
  );

  it('exposes 7 weekday labels and a formatted sample time label', () => {
    expect(days).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(sampleTimeLabel).toBe('Sample · Mon, 9:30 PM IST');
  });
});

describe('getPlaceStatus edge cases', () => {
  it('handles Saturday-to-Sunday midnight wrap, closed flags, and invalid inputs', () => {
    const saturdayNight: Pick<Place, 'hours'> = {
      hours: [{ dayOfWeek: 6, openTime: '20:00', closeTime: '02:00', crossesMidnight: true }],
    };
    expect(getPlaceStatus(saturdayNight, { day: 0, time: '01:59' })).toBe('Open');
    expect(getPlaceStatus(saturdayNight, { day: 0, time: '02:00' })).toBe('Hours unlisted');

    const closedDay: Pick<Place, 'hours'> = {
      hours: [{ dayOfWeek: 2, openTime: '00:00', closeTime: '23:59', isClosed: true }],
    };
    expect(getPlaceStatus(closedDay, { day: 2, time: '12:00' })).toBe('Closed');

    expect(getPlaceStatus({ hours: [] }, { day: 1, time: '12:00' })).toBe('Hours unlisted');
    expect(getPlaceStatus(saturdayNight, { day: 7, time: '12:00' })).toBe('Hours unlisted');
    expect(getPlaceStatus(saturdayNight, { day: 1, time: 'invalid' })).toBe('Hours unlisted');
  });
});
