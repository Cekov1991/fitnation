import { describe, expect, it } from 'vitest';
import { brandMarks, readableOn } from './brandMarks';

const GREEN = '#22C55E';
const status = { success: GREEN, warning: '#F59E0B', error: '#EF4444' };
const light = (primary: string, secondary: string) => brandMarks({ primary, secondary, background: '#F2F2F2', ...status });
const dark = (primary: string, secondary: string) => brandMarks({ primary, secondary, background: '#0A0A0A', ...status });

const TEAL = '#50ACB6';
const ORANGE = '#EC8B37';

describe('brandMarks', () => {
  it('marks what is done in the secondary colour, and a good result in the colour that is not red or yellow', () => {
    expect(light(TEAL, ORANGE)).toEqual({ done: ORANGE, success: TEAL });
    // The same brand with the two swapped, as a dark theme may do.
    expect(dark('#995B25', '#68A9B4')).toEqual({ done: '#68A9B4', success: '#68A9B4' });
  });

  it('marks what is done in the primary colour when the secondary cannot be read on the page', () => {
    expect(light('#053A7B', '#FBF004').done).toBe('#053A7B'); // pale yellow on the light page
    expect(dark('#F7E008', '#292A2C').done).toBe('#F7E008'); // near-black on the dark page
  });

  it('keeps the green for a good result when both brand colours are close to red or yellow', () => {
    expect(light('#9A6C27', '#9A6D28').success).toBe(GREEN);
    expect(light('#E50261', ORANGE).success).toBe(GREEN);
  });

  it('never takes a grey, a black or an unreadable colour for a good result', () => {
    expect(light('#000000', '#F4DD08').success).toBe(GREEN);
    expect(light('#808080', '#777777').success).toBe(GREEN);
    expect(light('#B8F5F0', ORANGE).success).toBe(GREEN);
  });

  it('prefers the brand colour further from red and yellow', () => {
    expect(light('#1D8F3A', '#1D4ED8').success).toBe('#1D4ED8');
  });

  it('falls back to the green when neither colour can be read, or is not a colour', () => {
    expect(light('#FFFFFF', '#F5F5F5')).toEqual({ done: GREEN, success: GREEN });
    expect(light('teal', '')).toEqual({ done: GREEN, success: GREEN });
  });
});

describe('readableOn', () => {
  const label = (fill: string) => readableOn(fill, 'white', 'black');
  const on = (fill: string) => (readableOn(fill, '#FFFFFF', '#0A0A0A') === '#FFFFFF' ? 'white' : 'black');

  it('keeps white wherever it can be read', () => {
    expect(['#995B25', '#E50261', '#053A7B', '#3B82F6', '#000000'].map(on)).toEqual(Array(5).fill('white'));
  });

  it('takes the dark label on a bright fill', () => {
    expect([TEAL, ORANGE, '#00B4C5', '#F97316', '#F7E008', '#FFFFFF'].map(on)).toEqual(Array(6).fill('black'));
  });

  it('keeps the light label when something is no colour', () => {
    expect(label(TEAL)).toBe('white');
    expect(readableOn('teal', '#FFFFFF', '#0A0A0A')).toBe('#FFFFFF');
  });
});
