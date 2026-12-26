import { describe, expect, it } from 'vitest';
import { getNextStatusChange, isOpenAt, type PlaceHours } from './index.js';

// Note: All timestamps are explicit UTC ISO strings; IST is UTC+5:30 (fixed).
// Calendar reference:
//   2026-12-20 = Sunday
//   2026-12-21 = Monday
//   2026-12-22 = Tuesday
//   2026-12-25 = Friday
//   2026-12-26 = Saturday
//   2026-12-27 = Sunday

const daytimeStall: PlaceHours = [
  { dayOfWeek: 1, openTime: '09:00', closeTime: '21:00', crossesMidnight: false },
];

const nightCanteen: PlaceHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  openTime: '18:00',
  closeTime: '03:30',
  crossesMidnight: true,
}));

const fridayOnlyOvernight: PlaceHours = [
  { dayOfWeek: 5, openTime: '19:00', closeTime: '04:00', crossesMidnight: true },
  { dayOfWeek: 6, openTime: '00:00', closeTime: '00:00', isClosed: true },
];

const saturdayIntoSundayContinuous: PlaceHours = [
  { dayOfWeek: 6, openTime: '18:00', closeTime: '03:30', crossesMidnight: true },
  { dayOfWeek: 0, openTime: '00:00', closeTime: '12:00', crossesMidnight: false },
];

const saturdayOvernightIntoMonday: PlaceHours = [
  { dayOfWeek: 6, openTime: '22:00', closeTime: '02:00', crossesMidnight: true },
  { dayOfWeek: 0, openTime: '00:00', closeTime: '23:59', crossesMidnight: false },
  { dayOfWeek: 1, openTime: '00:00', closeTime: '04:00', crossesMidnight: false },
];

const fullWeek24Hours: PlaceHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  openTime: '00:00',
  closeTime: '23:59',
  crossesMidnight: false,
}));

const singleDay24Hours: PlaceHours = [
  { dayOfWeek: 0, openTime: '00:00', closeTime: '23:59', crossesMidnight: false },
];

const multiDayContinuous: PlaceHours = [
  { dayOfWeek: 1, openTime: '00:00', closeTime: '23:59', crossesMidnight: false },
  { dayOfWeek: 2, openTime: '00:00', closeTime: '18:00', crossesMidnight: false },
];

const chaiCornerGapDays: PlaceHours = [
  { dayOfWeek: 1, openTime: '06:30', closeTime: '22:00', crossesMidnight: false },
  { dayOfWeek: 6, openTime: '06:30', closeTime: '22:00', crossesMidnight: false },
];

const splitShiftDay: PlaceHours = [
  { dayOfWeek: 2, openTime: '08:00', closeTime: '14:00', crossesMidnight: false },
  { dayOfWeek: 2, openTime: '17:00', closeTime: '22:00', crossesMidnight: false },
];

// Mirrors Saraswati Gate Medical Store (open Sun/Mon/Wed/Fri 08:00-01:00, closed Tue/Thu/Sat)
const alternatingOvernight: PlaceHours = [0, 1, 3, 5].map((dayOfWeek) => ({
  dayOfWeek,
  openTime: '08:00',
  closeTime: '01:00',
  crossesMidnight: true,
}));

describe('isOpenAt (IST UTC+5:30)', () => {
  it.each([
    ['before opening (Mon 08:59 IST)', daytimeStall, '2026-12-21T03:29:00Z', false],
    ['exact opening boundary (Mon 09:00 IST)', daytimeStall, '2026-12-21T03:30:00Z', true],
    ['last open minute (Mon 20:59 IST)', daytimeStall, '2026-12-21T15:29:00Z', true],
    ['exact closing boundary (Mon 21:00 IST)', daytimeStall, '2026-12-21T15:30:00Z', false],
    [
      'UTC midnight rollover before IST opening (Mon 05:29 IST)',
      daytimeStall,
      '2026-12-20T23:59:00Z',
      false,
    ],
    ['overnight canteen at 23:59 IST (Mon 23:59 IST)', nightCanteen, '2026-12-21T18:29:00Z', true],
    ['overnight canteen at 00:00 IST (Tue 00:00 IST)', nightCanteen, '2026-12-21T18:30:00Z', true],
    ['overnight canteen at 00:01 IST (Tue 00:01 IST)', nightCanteen, '2026-12-21T18:31:00Z', true],
    ['overnight canteen at 03:29 IST (Tue 03:29 IST)', nightCanteen, '2026-12-21T21:59:00Z', true],
    [
      'overnight canteen at exact close 03:30 IST (Tue 03:30 IST)',
      nightCanteen,
      '2026-12-21T22:00:00Z',
      false,
    ],
    [
      'overnight spillover into closed Saturday at 03:00 IST',
      fridayOnlyOvernight,
      '2026-12-25T21:30:00Z',
      true,
    ],
    [
      'overnight spillover into closed Saturday ends at 04:00 IST',
      fridayOnlyOvernight,
      '2026-12-25T22:30:00Z',
      false,
    ],
    [
      'alternating overnight spot stays open Tue 00:30 IST from Monday shift',
      alternatingOvernight,
      '2026-12-21T19:00:00Z',
      true,
    ],
    [
      'Saturday overnight wraps cleanly into Sunday 00:00 IST',
      saturdayIntoSundayContinuous,
      '2026-12-26T18:30:00Z',
      true,
    ],
    [
      'Saturday overnight merged with Sunday stays open at 05:00 IST',
      saturdayIntoSundayContinuous,
      '2026-12-26T23:30:00Z',
      true,
    ],
    [
      'Saturday-Sunday merged window closes at Sunday 12:00 IST',
      saturdayIntoSundayContinuous,
      '2026-12-27T06:30:00Z',
      false,
    ],
    [
      'Saturday-Sunday-Monday chain stays open at Sun 23:59 IST',
      saturdayOvernightIntoMonday,
      '2026-12-27T18:29:00Z',
      true,
    ],
    [
      '24/7 schedule stays open at 23:59 IST Saturday',
      fullWeek24Hours,
      '2026-12-26T18:29:00Z',
      true,
    ],
    ['24/7 schedule stays open at 00:00 IST Sunday', fullWeek24Hours, '2026-12-26T18:30:00Z', true],
    [
      'single-day 00:00-23:59 spot is open at 23:59 IST Sunday',
      singleDay24Hours,
      '2026-12-20T18:29:00Z',
      true,
    ],
    [
      'single-day 00:00-23:59 spot closes at 00:00 IST Monday',
      singleDay24Hours,
      '2026-12-20T18:30:00Z',
      false,
    ],
    [
      'midday break between split shifts is closed (Tue 15:00 IST)',
      splitShiftDay,
      '2026-12-22T09:30:00Z',
      false,
    ],
    ['empty or null schedule is always closed', [], '2026-12-21T06:00:00Z', false],
    [
      'all-closed schedule returns false',
      [{ dayOfWeek: 1, openTime: '00:00', closeTime: '00:00', isClosed: true }],
      '2026-12-21T06:00:00Z',
      false,
    ],
  ])('%s', (_label, hours, isoUtc, expected) => {
    expect(isOpenAt(hours, new Date(isoUtc))).toBe(expected);
  });

  it('rejects invalid dates and malformed times loudly', () => {
    expect(() => isOpenAt(daytimeStall, new Date('not-a-date'))).toThrow(RangeError);
    expect(() => isOpenAt(daytimeStall, '' as string)).toThrow(RangeError);
    expect(() => isOpenAt(daytimeStall, Number.NaN)).toThrow(RangeError);
    expect(() => isOpenAt(daytimeStall, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => isOpenAt(daytimeStall, null as unknown as Date)).toThrow(RangeError);
    expect(() => isOpenAt(daytimeStall, true as unknown as Date)).toThrow(RangeError);
    expect(() =>
      isOpenAt([{ dayOfWeek: 1, openTime: '25:00', closeTime: '21:00' }], '2026-12-21T06:00:00Z'),
    ).toThrow(RangeError);
    expect(() =>
      isOpenAt([{ dayOfWeek: 1, openTime: '09:60', closeTime: '21:00' }], '2026-12-21T06:00:00Z'),
    ).toThrow(RangeError);
    expect(() =>
      isOpenAt([{ dayOfWeek: 1, openTime: '9:00', closeTime: '21:00' }], '2026-12-21T06:00:00Z'),
    ).toThrow(RangeError);
    expect(() =>
      isOpenAt([{ dayOfWeek: 7, openTime: '09:00', closeTime: '21:00' }], '2026-12-21T06:00:00Z'),
    ).toThrow(RangeError);
    expect(() =>
      isOpenAt([{ dayOfWeek: -1, openTime: '09:00', closeTime: '21:00' }], '2026-12-21T06:00:00Z'),
    ).toThrow(RangeError);
  });

  it('handles null/undefined schedules, numeric timestamps, and explicit IST offsets', () => {
    expect(isOpenAt(null, '2026-12-21T06:00:00Z')).toBe(false);
    expect(isOpenAt(undefined, '2026-12-21T06:00:00Z')).toBe(false);

    // Numeric epoch ms for Mon 2026-12-21 09:00:00 IST
    expect(isOpenAt(daytimeStall, Date.UTC(2026, 11, 21, 3, 30, 0))).toBe(true);
    // Explicit +05:30 offset string
    expect(isOpenAt(daytimeStall, '2026-12-21T09:00:00+05:30')).toBe(true);
    expect(isOpenAt(daytimeStall, '2026-12-21T21:00:00+05:30')).toBe(false);

    // Equal open/close without isClosed produces no open window
    expect(
      isOpenAt(
        [{ dayOfWeek: 1, openTime: '12:00', closeTime: '12:00', crossesMidnight: false }],
        '2026-12-21T06:30:00Z',
      ),
    ).toBe(false);
  });
});

describe('getNextStatusChange (IST UTC+5:30)', () => {
  it.each([
    [
      'open daytime stall shows closing time',
      daytimeStall,
      '2026-12-21T06:30:00Z',
      'Closes at 9:00 PM',
    ],
    [
      'closed earlier same day omits day name',
      daytimeStall,
      '2026-12-21T01:30:00Z',
      'Opens at 9:00 AM',
    ],
    [
      'closed after closing on same day includes next week day',
      daytimeStall,
      '2026-12-21T16:00:00Z',
      'Opens Mon at 9:00 AM',
    ],
    [
      'overnight spot open after midnight shows morning close',
      fridayOnlyOvernight,
      '2026-12-25T21:30:00Z',
      'Closes at 4:00 AM',
    ],
    [
      'Sat overnight merged with Sun 00:00-12:00 does not fake-close at midnight',
      saturdayIntoSundayContinuous,
      '2026-12-26T16:30:00Z',
      'Closes at 12:00 PM',
    ],
    [
      'Sat overnight merged with Sun shows Sunday close at 02:00 IST',
      saturdayIntoSundayContinuous,
      '2026-12-26T20:30:00Z',
      'Closes at 12:00 PM',
    ],
    [
      'Sat-Sun-Mon chain shows Mon 4:00 AM close on Saturday night',
      saturdayOvernightIntoMonday,
      '2026-12-26T17:30:00Z',
      'Closes Mon at 4:00 AM',
    ],
    [
      'true 24/7 schedule returns Open 24 hours',
      fullWeek24Hours,
      '2026-12-23T18:29:00Z',
      'Open 24 hours',
    ],
    [
      'single 00:00-23:59 day returns Closes at 12:00 AM',
      singleDay24Hours,
      '2026-12-20T06:30:00Z',
      'Closes at 12:00 AM',
    ],
    [
      'single 00:00-23:59 day when closed returns next day open',
      singleDay24Hours,
      '2026-12-21T06:30:00Z',
      'Opens Sun at 12:00 AM',
    ],
    [
      'multi-day continuous block beyond 24h includes closing day',
      multiDayContinuous,
      '2026-12-21T04:30:00Z',
      'Closes Tue at 6:00 PM',
    ],
    [
      'multi-day closure skips closed days to next open day',
      chaiCornerGapDays,
      '2026-12-22T06:30:00Z',
      'Opens Sat at 6:30 AM',
    ],
    [
      'alternating overnight spot closed Tue 01:00 IST shows Wed 8:00 AM',
      alternatingOvernight,
      '2026-12-21T19:30:00Z',
      'Opens Wed at 8:00 AM',
    ],
    [
      'split shift midday break shows evening opening on same day',
      splitShiftDay,
      '2026-12-22T09:30:00Z',
      'Opens at 5:00 PM',
    ],
    ['empty or unlisted hours return null', [], '2026-12-21T06:30:00Z', null],
    ['null hours return null', null as unknown as PlaceHours, '2026-12-21T06:30:00Z', null],
    [
      'undefined hours return null',
      undefined as unknown as PlaceHours,
      '2026-12-21T06:30:00Z',
      null,
    ],
    [
      'all-closed days return null',
      [{ dayOfWeek: 0, openTime: '00:00', closeTime: '00:00', isClosed: true }],
      '2026-12-20T06:30:00Z',
      null,
    ],
    [
      'Saturday 23:59 wraps to next week Monday opening',
      daytimeStall,
      '2026-12-26T18:29:00Z',
      'Opens Mon at 9:00 AM',
    ],
  ])('%s', (_label, hours, isoUtc, expected) => {
    expect(getNextStatusChange(hours, new Date(isoUtc))).toBe(expected);
  });

  it('throws RangeError on null or invalid dates', () => {
    expect(() => getNextStatusChange(daytimeStall, null as unknown as Date)).toThrow(RangeError);
    expect(() => getNextStatusChange(daytimeStall, 'bad-date')).toThrow(RangeError);
  });
});
