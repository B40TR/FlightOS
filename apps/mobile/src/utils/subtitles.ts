/**
 * Lightweight SRT -> WebVTT converter for external subtitle files in the mobile player.
 */
export function convertSrtToVtt(srtText: string): string {
  const normalized = srtText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (normalized.trimStart().startsWith('WEBVTT')) {
    return normalized;
  }
  const converted = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  return `WEBVTT\n\n${converted.trimStart()}`;
}
