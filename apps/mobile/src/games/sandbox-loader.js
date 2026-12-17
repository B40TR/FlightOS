/*
 * FlightOS sandbox loader.
 *
 * This script runs inside the game iframe (sandbox="allow-scripts", opaque origin).
 * A sandboxed iframe without allow-same-origin is never controlled by the Service
 * Worker, so it cannot load game files from ./__flightos_game__/... Instead the host
 * reads the game's files from OPFS and posts them here as Blobs. This loader turns
 * them into blob: URLs created inside the sandbox, rewrites relative references in
 * HTML/CSS/JS, installs a small URL shim and then writes the game's entry HTML into
 * this document.
 *
 * Every relative URL in the game resolves against a fake, never-routable base
 * (https://game.flightos.invalid/...). The shim maps those URLs to blob: URLs; anything
 * not in the package is blocked by the document's CSP, so games stay offline.
 *
 * Kept as plain JS and loaded with Vite `?raw`, so the exact text injected into the
 * iframe does not depend on the bundler. `createRewriter` must stay self-contained:
 * it is also serialized into the game document as part of the shim.
 */

var FLIGHTOS_FAKE_ORIGIN = 'https://game.flightos.invalid/';

function createRewriter(fakeOrigin) {
  var MIME = {
    html: 'text/html', htm: 'text/html', js: 'text/javascript', mjs: 'text/javascript',
    css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg',
    jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
    ico: 'image/x-icon', avif: 'image/avif', wav: 'audio/wav', mp3: 'audio/mpeg',
    m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm',
    woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
    wasm: 'application/wasm', glb: 'model/gltf-binary', gltf: 'model/gltf+json',
    txt: 'text/plain', xml: 'application/xml', atlas: 'text/plain',
  };

  function mimeFor(path) {
    var ext = String(path).split('.').pop().toLowerCase();
    return MIME[ext] || 'application/octet-stream';
  }

  function fakeUrlFor(path) {
    return new URL(String(path).replace(/^\.?\//, ''), fakeOrigin).href;
  }

  // Key used for lookups: no query string, no fragment.
  function keyOf(absUrl) {
    var u = new URL(absUrl);
    return u.origin + u.pathname;
  }

  function isLocalRef(ref) {
    var r = String(ref).trim();
    if (!r || r.charAt(0) === '#') return false;
    // data:, blob:, http:, about:, javascript: ... are left alone
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(r)) return r.indexOf(fakeOrigin) === 0;
    if (r.indexOf('//') === 0) return false;
    return true;
  }

  // Returns the blob: URL for a reference, or null if it is not a packaged file.
  function lookup(map, ref, baseUrl) {
    if (!isLocalRef(ref)) return null;
    var abs;
    try { abs = new URL(String(ref).trim(), baseUrl); } catch (_) { return null; }
    if (abs.href.indexOf(fakeOrigin) !== 0) return null;
    var hit = map[keyOf(abs.href)];
    if (!hit) return null;
    return hit + abs.hash;
  }

  function mapRef(map, ref, baseUrl) {
    var hit = lookup(map, ref, baseUrl);
    return hit === null ? ref : hit;
  }

  // JS: turn relative module specifiers into absolute fake URLs. The import map then
  // points those at blob: URLs. A module loaded from a blob: URL cannot resolve
  // relative specifiers itself, and circular imports would make it impossible to
  // know every blob: URL up front, so this indirection is needed.
  function rewriteJs(code, fileUrl) {
    function abs(spec) {
      try { return new URL(spec, fileUrl).href; } catch (_) { return spec; }
    }
    var out = String(code);
    // import x from './a.js'; export { y } from '../b.js'; (also minified/multi-line)
    out = out.replace(/(\b(?:import|export)\b[^'"`;()]*?\bfrom\s*)(['"])(\.{1,2}\/[^'"\n]*)\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // import './side-effect.js'
    out = out.replace(/(\bimport\s*)(['"])(\.{1,2}\/[^'"\n]*)\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // import('./lazy.js')
    out = out.replace(/(\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"\n]*)\2/g,
      function (_m, pre, q, spec) { return pre + q + abs(spec) + q; });
    // new URL('./asset.png', import.meta.url) keeps working against the fake base
    out = out.replace(/\bimport\.meta\.url\b/g, JSON.stringify(fileUrl));
    return out;
  }

  // CSS: url(...) and @import "..." point straight at blob: URLs.
  function rewriteCss(css, fileUrl, map) {
    var out = String(css);
    out = out.replace(/@import\s+(['"])([^'"]+)\1/g, function (m, q, ref) {
      var hit = lookup(map, ref, fileUrl);
      return hit === null ? m : '@import url(' + q + hit + q + ')';
    });
    out = out.replace(/url\(\s*(['"]?)([^'")]+?)\1\s*\)/g, function (m, q, ref) {
      var hit = lookup(map, ref, fileUrl);
      return hit === null ? m : 'url(' + q + hit + q + ')';
    });
    return out;
  }

  function rewriteSrcset(value, baseUrl, map) {
    return String(value).split(',').map(function (part) {
      var bits = part.trim().split(/\s+/);
      if (!bits[0]) return part;
      bits[0] = mapRef(map, bits[0], baseUrl);
      return bits.join(' ');
    }).join(', ');
  }

  return {
    mimeFor: mimeFor,
    fakeUrlFor: fakeUrlFor,
    keyOf: keyOf,
    lookup: lookup,
    mapRef: mapRef,
    rewriteJs: rewriteJs,
    rewriteCss: rewriteCss,
    rewriteSrcset: rewriteSrcset,
  };
}

// Runs inside the finished game document, before any game script.
function flightosInstallShim(fakeOrigin, map, token) {
  var rw = createRewriter(fakeOrigin);
  window.__FLIGHTOS_TOKEN__ = token;
  try {
    // Absolute URL on purpose: a bare '#...' would resolve against <base> and leave the page.
    if (!/flightos_token=/.test(String(location.hash))) {
      location.replace(String(location.href).split('#')[0] + '#flightos_token=' + token);
    }
  } catch (_) { /* SDK also reads window.__FLIGHTOS_TOKEN__ */ }

  function mapUrl(u) {
    if (u === null || u === undefined) return u;
    if (typeof u !== 'string' && !(u instanceof URL)) return u;
    var hit = rw.lookup(map, String(u), document.baseURI);
    return hit === null ? u : hit;
  }
  window.__flightosMapUrl = mapUrl;

  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (input, init) {
      if (typeof Request !== 'undefined' && input instanceof Request) {
        var mapped = mapUrl(input.url);
        if (mapped !== input.url) return origFetch.call(this, mapped, init);
        return origFetch.call(this, input, init);
      }
      return origFetch.call(this, mapUrl(input), init);
    };
  }

  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var args = Array.prototype.slice.call(arguments);
    args[1] = mapUrl(url);
    return origOpen.apply(this, args);
  };

  function patchProp(Ctor, prop) {
    if (!Ctor || !Ctor.prototype) return;
    var desc = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
    if (!desc || !desc.set) return;
    Object.defineProperty(Ctor.prototype, prop, {
      configurable: true,
      enumerable: desc.enumerable,
      get: desc.get,
      set: function (v) { desc.set.call(this, mapUrl(v)); },
    });
  }
  patchProp(window.HTMLImageElement, 'src');
  patchProp(window.HTMLScriptElement, 'src');
  patchProp(window.HTMLMediaElement, 'src');
  patchProp(window.HTMLSourceElement, 'src');
  patchProp(window.HTMLLinkElement, 'href');
  patchProp(window.HTMLVideoElement, 'poster');
  patchProp(window.HTMLInputElement, 'src');
  patchProp(window.HTMLImageElement, 'srcset');

  var URL_ATTRS = { src: 1, href: 1, poster: 1 };
  var origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    var n = String(name).toLowerCase();
    if (URL_ATTRS[n] && !(this instanceof HTMLAnchorElement) && !(this instanceof HTMLIFrameElement)) {
      return origSetAttr.call(this, name, mapUrl(value));
    }
    if (n === 'srcset') return origSetAttr.call(this, name, rw.rewriteSrcset(value, document.baseURI, map));
    return origSetAttr.call(this, name, value);
  };

  if (window.Audio) {
    var OrigAudio = window.Audio;
    var PatchedAudio = function Audio(src) {
      var a = new OrigAudio();
      if (src !== undefined) a.src = src;
      return a;
    };
    PatchedAudio.prototype = OrigAudio.prototype;
    window.Audio = PatchedAudio;
  }

  if (window.Worker) {
    var OrigWorker = window.Worker;
    var PatchedWorker = function Worker(url, opts) { return new OrigWorker(mapUrl(url), opts); };
    PatchedWorker.prototype = OrigWorker.prototype;
    window.Worker = PatchedWorker;
  }

  if (window.FontFace) {
    var OrigFontFace = window.FontFace;
    var PatchedFontFace = function FontFace(family, source, desc) {
      if (typeof source === 'string') source = rw.rewriteCss(source, document.baseURI, map);
      return new OrigFontFace(family, source, desc);
    };
    PatchedFontFace.prototype = OrigFontFace.prototype;
    window.FontFace = PatchedFontFace;
  }
}

var FLIGHTOS_GAME_CSP =
  "default-src blob: data:; " +
  "script-src blob: data: 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; " +
  "style-src blob: data: 'unsafe-inline'; img-src blob: data:; media-src blob: data:; " +
  "font-src blob: data:; connect-src blob: data:; worker-src blob:; frame-src blob: data:";

async function flightosBuildGameDocument(files, entryPath, token, fakeOrigin, mkUrl) {
  var rw = createRewriter(fakeOrigin);
  var map = Object.create(null);
  var byKey = Object.create(null);
  var ext = function (p) { return String(p).split('.').pop().toLowerCase(); };
  var cssFiles = [];
  var jsFiles = [];

  for (var i = 0; i < files.length; i++) {
    var f = files[i];
    var url = rw.fakeUrlFor(f.path);
    byKey[rw.keyOf(url)] = f;
    var e = ext(f.path);
    if (e === 'css') cssFiles.push(f);
    else if (e === 'js' || e === 'mjs') jsFiles.push(f);
    else map[rw.keyOf(url)] = mkUrl(new Blob([f.blob], { type: rw.mimeFor(f.path) }));
  }

  for (var j = 0; j < jsFiles.length; j++) {
    var jf = jsFiles[j];
    var jurl = rw.fakeUrlFor(jf.path);
    var code = rw.rewriteJs(await jf.blob.text(), jurl);
    map[rw.keyOf(jurl)] = mkUrl(new Blob([code], { type: 'text/javascript' }));
  }

  // CSS may @import other CSS: build dependencies first (cycles fall back to raw refs).
  var cssState = Object.create(null);
  async function buildCss(cf) {
    var curl = rw.fakeUrlFor(cf.path);
    var key = rw.keyOf(curl);
    if (cssState[key]) return;
    cssState[key] = 'busy';
    var text = await cf.blob.text();
    var importRe = /@import\s+(?:url\(\s*)?(['"]?)([^'")\s;]+)\1/g;
    var m;
    while ((m = importRe.exec(text))) {
      try {
        var depKey = rw.keyOf(new URL(m[2], curl).href);
        if (byKey[depKey] && !cssState[depKey] && ext(byKey[depKey].path) === 'css') await buildCss(byKey[depKey]);
      } catch (_) { /* ignore bad refs */ }
    }
    map[key] = mkUrl(new Blob([rw.rewriteCss(text, curl, map)], { type: 'text/css' }));
    cssState[key] = 'done';
  }
  for (var k = 0; k < cssFiles.length; k++) await buildCss(cssFiles[k]);

  var entryUrl = rw.fakeUrlFor(entryPath);
  var entry = byKey[rw.keyOf(entryUrl)];
  if (!entry) throw new Error('Không tìm thấy tệp khởi chạy của game: ' + entryPath);
  var doc = new DOMParser().parseFromString(await entry.blob.text(), 'text/html');

  var attrTargets = [
    ['script[src]', 'src'], ['link[href]', 'href'], ['img[src]', 'src'], ['audio[src]', 'src'],
    ['video[src]', 'src'], ['source[src]', 'src'], ['video[poster]', 'poster'], ['track[src]', 'src'],
    ['input[type="image"][src]', 'src'], ['iframe[src]', 'src'], ['embed[src]', 'src'], ['object[data]', 'data'],
  ];
  attrTargets.forEach(function (t) {
    doc.querySelectorAll(t[0]).forEach(function (el) {
      el.setAttribute(t[1], rw.mapRef(map, el.getAttribute(t[1]), entryUrl));
    });
  });
  doc.querySelectorAll('[srcset]').forEach(function (el) {
    el.setAttribute('srcset', rw.rewriteSrcset(el.getAttribute('srcset'), entryUrl, map));
  });
  doc.querySelectorAll('style').forEach(function (el) {
    el.textContent = rw.rewriteCss(el.textContent, entryUrl, map);
  });
  doc.querySelectorAll('[style]').forEach(function (el) {
    el.setAttribute('style', rw.rewriteCss(el.getAttribute('style'), entryUrl, map));
  });
  doc.querySelectorAll('script:not([src])').forEach(function (el) {
    var type = (el.getAttribute('type') || '').trim().toLowerCase();
    if (type === 'module') el.textContent = rw.rewriteJs(el.textContent, entryUrl);
  });
  doc.querySelectorAll('base').forEach(function (el) { el.remove(); });

  // Import map: every packaged file by its fake URL, so module imports resolve.
  var imports = {};
  Object.keys(map).forEach(function (key) { imports[key] = map[key]; });

  // JSON placed inside <script> must not be able to close the tag.
  function safeJson(v) { return JSON.stringify(v).replace(/</g, '\\u003c'); }

  var head = doc.head;
  var first = head.firstChild;
  function add(el) { head.insertBefore(el, first); }

  var csp = doc.createElement('meta');
  csp.setAttribute('http-equiv', 'Content-Security-Policy');
  csp.setAttribute('content', FLIGHTOS_GAME_CSP);
  add(csp);
  var base = doc.createElement('base');
  base.setAttribute('href', entryUrl);
  add(base);
  var shim = doc.createElement('script');
  shim.textContent =
    createRewriter.toString() + '\n' + flightosInstallShim.toString() + '\n' +
    'flightosInstallShim(' + safeJson(fakeOrigin) + ',' + safeJson(imports) + ',' + safeJson(token) + ');';
  add(shim);
  var importMap = doc.createElement('script');
  importMap.setAttribute('type', 'importmap');
  importMap.textContent = safeJson({ imports: imports });
  add(importMap);
  // Keep charset first
  var charset = doc.querySelector('meta[charset]');
  if (charset) head.insertBefore(charset, head.firstChild);

  return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
}

// Boot: wait for the host to send the game files, then replace this document.
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !window.parent || window.parent === window) return;
  var PROTOCOL = 'flightos-sdk-v1';
  var started = false;
  var mkUrl = function (blob) { return URL.createObjectURL(blob); };

  function fail(msg) {
    document.body.innerHTML = '';
    var box = document.createElement('div');
    box.style.cssText = 'font:14px -apple-system,sans-serif;color:#F2EFE8;padding:24px;';
    box.textContent = 'Không mở được game: ' + msg;
    document.body.appendChild(box);
    window.parent.postMessage({ protocol: PROTOCOL, type: 'loader-error', error: msg }, '*');
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent) return;
    var msg = event.data;
    if (!msg || msg.protocol !== PROTOCOL || msg.type !== 'load' || started) return;
    started = true;
    flightosBuildGameDocument(msg.files, msg.entry, msg.token, FLIGHTOS_FAKE_ORIGIN, mkUrl).then(function (html) {
      document.open();
      document.write(html);
      document.close();
    }).catch(function (err) {
      fail(err && err.message ? err.message : String(err));
    });
  });
  window.parent.postMessage({ protocol: PROTOCOL, type: 'loader-ready' }, '*');
})();
