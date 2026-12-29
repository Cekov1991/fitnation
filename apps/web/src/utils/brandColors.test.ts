import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { PartnerVisualIdentityResource } from '@fit-nation/shared';
import { brandColors } from './brandColors';

const src = join(__dirname, '..');
const css = readFileSync(join(src, 'index.css'), 'utf8');

/** The value index.css gives a variable, within the block that starts with `selector`. */
function cssValue(selector: string, name: string) {
  const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
  return new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(block)?.[1].toLowerCase();
}

describe('brandColors', () => {
  it('without a Partner gives the colours index.css starts with', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const colors = brandColors(null, scheme);
      for (const [name, value] of Object.entries(colors)) {
        expect(cssValue(':root', `--color-${name}`), name).toBe(value.toLowerCase());
      }
    }
  });

  it("follows a Partner's colours, and the scheme", () => {
    const identity = {
      primary_color: '#50ACB6',
      secondary_color: '#EC8B37',
      primary_color_dark: '#995B25',
      secondary_color_dark: '#68A9B4',
    } as PartnerVisualIdentityResource;
    expect(brandColors(identity, 'light')).toEqual({ primary: '#50ACB6', secondary: '#EC8B37', done: '#EC8B37', success: '#50ACB6' });
    expect(brandColors(identity, 'dark')).toEqual({ primary: '#995B25', secondary: '#68A9B4', done: '#68A9B4', success: '#68A9B4' });
  });

  it('judges the marks against the page index.css paints', () => {
    // A secondary the page would swallow gives way to the primary.
    const secondaryIs = (color: string) => ({ primary_color: '#1D4ED8', secondary_color: color }) as PartnerVisualIdentityResource;
    expect(brandColors(secondaryIs(cssValue('[data-theme="light"]', '--color-bg-base')!), 'light').done).toBe('#1D4ED8');
    expect(brandColors(secondaryIs(cssValue('[data-theme="dark"]', '--color-bg-base')!), 'dark').done).toBe('#1D4ED8');
  });
});

describe('the web app has no green of its own', () => {
  // The fallback green lives in brandColors.ts; everything else follows the Partner.
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .map(file => join(src, file))
    .filter(file => /\.(tsx?|css)$/.test(file) && !/\.test\.|brandColors\.ts$/.test(file));
  const green =
    /\b(?:green|emerald|lime)-\d{2,3}|#(?:4ade80|22c55e|16a34a|34d399|10b981|059669)\b|\b(?:74|34|22|52|16|5)[ ,]+(?:222|197|163|211|185|150)[ ,]+(?:128|94|74|153|129|105)\b/gi;

  it('uses done and success instead', () => {
    const found = files.flatMap(file => (readFileSync(file, 'utf8').match(green) ?? []).map(hit => `${relative(src, file)}: ${hit}`));
    expect(files.length).toBeGreaterThan(50);
    expect(found).toEqual([]);
  });
});
