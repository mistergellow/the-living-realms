import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Request #178: pages load on demand, but every stylesheet loads up front
 * from src/app/styles.ts, in cascade order. A sheet missing from that list
 * would only arrive with its page — after theme.css, and missing on the
 * other pages that share its classes.
 */
const SRC = join(__dirname, '../src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? cssFiles(join(dir, e.name))
      : e.name.endsWith('.css')
        ? [join(dir, e.name)]
        : [],
  );
}

describe('stylesheets', () => {
  const list = readFileSync(join(SRC, 'app/styles.ts'), 'utf8');
  const listed = [...list.matchAll(/import '\.\.\/(.+?\.css)'/g)].map((m) => m[1]!);
  // tokens.css is pulled in by global.css (@import).
  const all = cssFiles(SRC)
    .map((f) => relative(SRC, f))
    .filter((f) => f !== 'styles/tokens.css');

  it('every stylesheet is in src/app/styles.ts', () => {
    expect(all.filter((f) => !listed.includes(f))).toEqual([]);
  });

  it('the theme comes after every feature stylesheet', () => {
    const theme = listed.indexOf('styles/theme.css');
    const features = listed.filter((f) => f.startsWith('features/'));
    expect(features.every((f) => listed.indexOf(f) < theme)).toBe(true);
  });
});
