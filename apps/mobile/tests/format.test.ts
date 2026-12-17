import { describe, expect, it } from 'vitest';
import { escapeHtml, formatBytes, formatDuration } from '../src/utils/format';

describe('format utilities', () => {
  it('formats bytes accurately', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024 * 1024)).toBe('1.00 MB');
    expect(formatBytes(2.5 * 1024 * 1024 * 1024)).toBe('2.50 GB');
    expect(formatBytes(null)).toBe('N/A');
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatDuration(null)).toBe('--:--');
  });

  it('escapes HTML safely', () => {
    expect(escapeHtml('<script>"alert"</script>')).toBe(
      '&lt;script&gt;&quot;alert&quot;&lt;/script&gt;'
    );
  });
});
