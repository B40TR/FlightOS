import { describe, expect, it } from 'vitest';
import { validateGameManifest } from '../src/games/game-installer';
import { clampFabCoords, validateSdkMessage } from '../src/games/runtime';
import { isSafeRelativePath } from '../src/games/zip-reader';

describe('FlightOS Game Platform Security & Validation', () => {
  it('blocks unsafe relative paths and directory traversal', () => {
    expect(isSafeRelativePath('index.html')).toBe(true);
    expect(isSafeRelativePath('assets/sprites/hero.png')).toBe(true);
    expect(isSafeRelativePath('../secret.txt')).toBe(false);
    expect(isSafeRelativePath('assets/../../evil.js')).toBe(false);
    expect(isSafeRelativePath('/etc/passwd')).toBe(false);
    expect(isSafeRelativePath('C:/Windows/win.ini')).toBe(false);
    expect(isSafeRelativePath('foo\0bar.js')).toBe(false);
  });

  it('validates game.json manifest v1 and rejects invalid manifests', () => {
    const valid = {
      schemaVersion: 1,
      id: 'demo-canvas2d',
      name: 'Demo A',
      version: '1.0.0',
      description: 'Test',
      entry: 'index.html',
      orientation: 'portrait',
      engine: 'canvas2d',
      offline: true,
      sdkVersion: 1,
      saveVersion: 1,
      recommendedFPS: 30,
    };
    const files = new Set(['game.json', 'index.html']);
    expect(validateGameManifest(valid, files).id).toBe('demo-canvas2d');

    expect(() => validateGameManifest({ ...valid, schemaVersion: 2 }, files)).toThrow();
    expect(() => validateGameManifest({ ...valid, id: 'Bad ID!' }, files)).toThrow();
    expect(() => validateGameManifest({ ...valid, entry: 'missing.html' }, files)).toThrow();
    expect(() => validateGameManifest({ ...valid, offline: false }, files)).toThrow();
  });

  it('enforces sessionToken & protocol on SDK runtime messages', () => {
    const token = 'tok_abc123';
    const good = {
      protocol: 'flightos-sdk-v1',
      token,
      requestId: 'req_1',
      action: 'save',
      payload: { slot: 'auto', data: { score: 42 } },
    };
    expect(validateSdkMessage(good, token)?.action).toBe('save');
    expect(validateSdkMessage({ ...good, token: 'wrong_token' }, token)).toBeNull();
    expect(validateSdkMessage({ ...good, protocol: 'evil-proto' }, token)).toBeNull();
    expect(validateSdkMessage(null, token)).toBeNull();
  });

  it('clamps floating control button inside safe viewport bounds for portrait and landscape', () => {
    const insets = { top: 44, right: 12, bottom: 34, left: 12 };
    // Portrait 390x844
    expect(clampFabCoords(-50, -20, 390, 844, insets)).toEqual({ x: 12, y: 44 });
    expect(clampFabCoords(500, 900, 390, 844, insets)).toEqual({ x: 334, y: 766 });
    // Landscape 844x390
    expect(clampFabCoords(900, 500, 844, 390, { top: 12, right: 44, bottom: 21, left: 44 })).toEqual({
      x: 756,
      y: 325,
    });
  });
});
