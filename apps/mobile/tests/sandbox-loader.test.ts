import { describe, expect, it } from 'vitest';
import loaderSource from '../src/games/sandbox-loader.js?raw';
import { buildLoaderSrcdoc } from '../src/games/runtime';

type Rewriter = {
  fakeUrlFor: (p: string) => string;
  keyOf: (u: string) => string;
  lookup: (map: Record<string, string>, ref: string, base: string) => string | null;
  rewriteJs: (code: string, fileUrl: string) => string;
  rewriteCss: (css: string, fileUrl: string, map: Record<string, string>) => string;
  rewriteSrcset: (v: string, base: string, map: Record<string, string>) => string;
};

// The loader is plain JS that runs inside the iframe; in Node its boot code is a no-op.
const { createRewriter, FAKE } = new Function(
  `${loaderSource}\nreturn { createRewriter, FAKE: FLIGHTOS_FAKE_ORIGIN };`
)() as { createRewriter: (o: string) => Rewriter; FAKE: string };

const rw = createRewriter(FAKE);

describe('sandbox loader rewriting', () => {
  it('builds fake URLs under the never-routable origin', () => {
    expect(FAKE).toBe('https://game.flightos.invalid/');
    expect(rw.fakeUrlFor('js/main.js')).toBe('https://game.flightos.invalid/js/main.js');
    expect(rw.fakeUrlFor('./assets/a b.png')).toBe('https://game.flightos.invalid/assets/a%20b.png');
  });

  it('rewrites relative module specifiers to absolute fake URLs', () => {
    const file = rw.fakeUrlFor('js/main.js');
    const src = [
      "import { a } from './math.js';",
      'import {\n  b,\n  c\n} from "../lib/util.js";',
      "import './side.js';",
      "export * from './reexport.js';",
      "const m = await import('./lazy.js');",
      'import x from"./min.js";',
      "import react from 'react';",
      "const u = new URL('./img.png', import.meta.url);",
    ].join('\n');
    const out = rw.rewriteJs(src, file);
    expect(out).toContain("from 'https://game.flightos.invalid/js/math.js'");
    expect(out).toContain('from "https://game.flightos.invalid/lib/util.js"');
    expect(out).toContain("import 'https://game.flightos.invalid/js/side.js'");
    expect(out).toContain("from 'https://game.flightos.invalid/js/reexport.js'");
    expect(out).toContain("import('https://game.flightos.invalid/js/lazy.js')");
    expect(out).toContain('from"https://game.flightos.invalid/js/min.js"');
    expect(out).toContain("from 'react'");
    expect(out).toContain(`new URL('./img.png', "https://game.flightos.invalid/js/main.js")`);
  });

  it('maps CSS url() and @import to blob URLs and leaves the rest alone', () => {
    const map = {
      [rw.keyOf(rw.fakeUrlFor('assets/bg.png'))]: 'blob:null/bg',
      [rw.keyOf(rw.fakeUrlFor('css/base.css'))]: 'blob:null/base',
      [rw.keyOf(rw.fakeUrlFor('fonts/a.woff2'))]: 'blob:null/font',
    };
    const file = rw.fakeUrlFor('css/style.css');
    const css =
      '@import "base.css";\n' +
      'body{background:url(../assets/bg.png)}\n' +
      "@font-face{src:url('../fonts/a.woff2?v=2#x') format('woff2')}\n" +
      '.x{background:url(data:image/png;base64,AAA)} .y{background:url(https://evil.example/a.png)}\n' +
      '.z{background:url(../assets/missing.png)}';
    const out = rw.rewriteCss(css, file, map);
    expect(out).toContain('@import url("blob:null/base")');
    expect(out).toContain('url(blob:null/bg)');
    expect(out).toContain("url('blob:null/font#x')");
    expect(out).toContain('url(data:image/png;base64,AAA)');
    expect(out).toContain('url(https://evil.example/a.png)');
    expect(out).toContain('url(../assets/missing.png)');
  });

  it('only resolves packaged files', () => {
    const map = { [rw.keyOf(rw.fakeUrlFor('a.png'))]: 'blob:null/a' };
    const base = rw.fakeUrlFor('index.html');
    expect(rw.lookup(map, './a.png?cache=1', base)).toBe('blob:null/a');
    expect(rw.lookup(map, 'https://game.flightos.invalid/a.png', base)).toBe('blob:null/a');
    expect(rw.lookup(map, '../../a.png', base)).toBe('blob:null/a');
    expect(rw.lookup(map, '//cdn.example/a.png', base)).toBeNull();
    expect(rw.lookup(map, 'http://example.com/a.png', base)).toBeNull();
    expect(rw.lookup(map, 'b.png', base)).toBeNull();
    expect(rw.rewriteSrcset('a.png 1x, b.png 2x', base, map)).toBe('blob:null/a 1x, b.png 2x');
  });

  it('builds a loader document whose script cannot be cut short', () => {
    const html = buildLoaderSrcdoc();
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html.match(/<\/script/gi)).toHaveLength(1);
    expect(html).toContain('loader-ready');
  });
});
