/**
 * Zero-dependency streaming ZIP / .flightgame reader with strict security checks:
 * - Path traversal & unsafe absolute path blocking
 * - Duplicate path rejection
 * - ZIP bomb protection (max files, max uncompressed size, max compression ratio)
 * - Supports STORE (0) and DEFLATE (8) via built-in DecompressionStream('deflate-raw')
 */

export const MAX_GAME_FILES = 2000;
export const MAX_GAME_UNCOMPRESSED_BYTES = 256 * 1024 * 1024; // 256 MB
export const MAX_COMPRESSION_RATIO = 120;

export interface ZipEntryMeta {
  name: string;
  rawName: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

export function isSafeRelativePath(rel: string): boolean {
  if (!rel || rel.startsWith('/') || rel.startsWith('\\') || rel.includes('\0')) return false;
  const firstSeg = rel.split('/')[0];
  if (firstSeg.includes(':')) return false;
  const parts = rel.replace(/\\/g, '/').split('/');
  return parts.every((p) => p !== '' && p !== '.' && p !== '..');
}

export async function parseZipCentralDirectory(file: Blob): Promise<{
  entries: ZipEntryMeta[];
  totalUncompressedBytes: number;
}> {
  const tailSize = Math.min(file.size, 65557);
  const tailBuf = new Uint8Array(await file.slice(file.size - tailSize, file.size).arrayBuffer());
  const tailView = new DataView(tailBuf.buffer);

  // Locate End of Central Directory signature 0x06054b50
  let eocdOffset = -1;
  for (let i = tailBuf.length - 22; i >= 0; i--) {
    if (tailView.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Tệp không phải gói ZIP/.flightgame hợp lệ (thiếu EOCD).');
  }

  const totalEntries = tailView.getUint16(eocdOffset + 10, true);
  const cdSize = tailView.getUint32(eocdOffset + 12, true);
  const cdOffset = tailView.getUint32(eocdOffset + 16, true);

  if (totalEntries > MAX_GAME_FILES) {
    throw new Error(`Chặn ZIP bomb: quá nhiều tệp (${totalEntries} > ${MAX_GAME_FILES}).`);
  }
  if (cdOffset + cdSize > file.size) {
    throw new Error('Cấu trúc Central Directory của gói nén bị hỏng.');
  }

  const cdBuf = new Uint8Array(await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer());
  const cdView = new DataView(cdBuf.buffer);
  const decoder = new TextDecoder('utf-8');

  const rawEntries: ZipEntryMeta[] = [];
  let ptr = 0;
  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > cdBuf.length || cdView.getUint32(ptr, true) !== 0x02014b50) {
      throw new Error('Header Central Directory không hợp lệ.');
    }
    const method = cdView.getUint16(ptr + 10, true);
    const compressedSize = cdView.getUint32(ptr + 20, true);
    const uncompressedSize = cdView.getUint32(ptr + 24, true);
    const nameLen = cdView.getUint16(ptr + 28, true);
    const extraLen = cdView.getUint16(ptr + 30, true);
    const commentLen = cdView.getUint16(ptr + 32, true);
    const localHeaderOffset = cdView.getUint32(ptr + 42, true);

    const rawName = decoder.decode(cdBuf.subarray(ptr + 46, ptr + 46 + nameLen)).replace(/\\/g, '/');
    ptr += 46 + nameLen + extraLen + commentLen;

    if (rawName.endsWith('/')) continue; // skip directory entries

    rawEntries.push({
      name: rawName,
      rawName,
      compressionMethod: method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

  // Detect optional single top-level wrapper directory
  let prefix = '';
  const allNames = rawEntries.map((e) => e.rawName);
  if (allNames.length > 0 && allNames.every((n) => n.includes('/')) && !allNames.includes('game.json')) {
    const roots = new Set(allNames.map((n) => n.split('/')[0]));
    if (roots.size === 1) {
      prefix = `${Array.from(roots)[0]}/`;
    }
  }

  const seen = new Set<string>();
  let totalUncompressedBytes = 0;
  const entries: ZipEntryMeta[] = [];

  for (const e of rawEntries) {
    const normalized = prefix && e.rawName.startsWith(prefix) ? e.rawName.slice(prefix.length) : e.rawName;
    if (!isSafeRelativePath(normalized)) {
      throw new Error(`Chặn đường dẫn không an toàn trong gói nén: "${e.rawName}"`);
    }
    if (seen.has(normalized)) {
      throw new Error(`Trùng lặp đường dẫn trong gói nén: "${normalized}"`);
    }
    if (e.compressionMethod !== 0 && e.compressionMethod !== 8) {
      throw new Error(`Phương thức nén không được hỗ trợ (${e.compressionMethod}) ở tệp "${normalized}"`);
    }
    if (
      e.compressedSize > 0 &&
      e.uncompressedSize > 1024 * 1024 &&
      e.uncompressedSize / e.compressedSize > MAX_COMPRESSION_RATIO
    ) {
      throw new Error(`Chặn ZIP bomb: tỷ lệ nén bất thường ở tệp "${normalized}"`);
    }
    totalUncompressedBytes += e.uncompressedSize;
    if (totalUncompressedBytes > MAX_GAME_UNCOMPRESSED_BYTES) {
      throw new Error('Chặn ZIP bomb: tổng dung lượng giải nén vượt quá 256 MB.');
    }

    seen.add(normalized);
    entries.push({ ...e, name: normalized });
  }

  return { entries, totalUncompressedBytes };
}

export async function extractZipEntryBytes(file: Blob, entry: ZipEntryMeta): Promise<Uint8Array> {
  const lhBuf = new Uint8Array(
    await file.slice(entry.localHeaderOffset, entry.localHeaderOffset + 30).arrayBuffer()
  );
  const lhView = new DataView(lhBuf.buffer);
  if (lhView.getUint32(0, true) !== 0x04034b50) {
    throw new Error(`Local file header không hợp lệ cho "${entry.name}"`);
  }
  const nameLen = lhView.getUint16(26, true);
  const extraLen = lhView.getUint16(28, true);
  const dataStart = entry.localHeaderOffset + 30 + nameLen + extraLen;
  const compressedSlice = file.slice(dataStart, dataStart + entry.compressedSize);

  if (entry.compressionMethod === 0) {
    return new Uint8Array(await compressedSlice.arrayBuffer());
  }

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ DecompressionStream để giải nén .flightgame.');
  }

  const stream = compressedSlice.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_GAME_UNCOMPRESSED_BYTES || (entry.uncompressedSize > 0 && total > entry.uncompressedSize + 65536)) {
      await reader.cancel();
      throw new Error(`Chặn ZIP bomb khi giải nén tệp "${entry.name}".`);
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}
