import * as FileSystem from 'expo-file-system/legacy';
import { t } from '../i18n';

/**
 * IP kameradan HD rasm olish (HTTP snapshot + Digest auth).
 *
 * Android'dagi native `captureFrame()` ham aynan shu ishni qilardi (ISAPI
 * /picture endpoint'idan JPEG yuklab olardi), lekin native modul faqat
 * Android uchun yozilgan. Bu servis o'sha logikani JS'da takrorlaydi,
 * shuning uchun iOS'da (va Expo Go'da) ham ishlaydi.
 */

export interface CameraTarget {
  host: string;
  user: string;
  password: string;
}

/** Kameradan rasm so'raladigan yo'llar (birinchi ishlagani ishlatiladi). */
const SNAPSHOT_PATHS = [
  '/ISAPI/Streaming/channels/101/picture',
  '/ISAPI/Streaming/channels/102/picture',
  '/onvif/snapshot',
  '/cgi-bin/snapshot.cgi',
  '/snapshot.jpg',
];

const REQUEST_TIMEOUT_MS = 8000;

/* ------------------------------------------------------------------ *
 * URL parsing
 * ------------------------------------------------------------------ */

/**
 * `rtsp://user:pass@192.168.1.50:554/...` ko'rinishidagi URL'dan yoki
 * alohida sozlamalardan kamera manzilini ajratib oladi.
 */
export function resolveCameraTarget(
  streamUrl: string,
  fallbackIp: string,
  fallbackUser: string,
  fallbackPassword: string
): CameraTarget {
  let host = (fallbackIp || '').trim();
  let user = fallbackUser;
  let password = fallbackPassword;

  const url = (streamUrl || '').trim();
  if (url) {
    const withoutScheme = url.includes('://') ? url.split('://')[1] : url;
    const atIndex = withoutScheme.lastIndexOf('@');

    if (atIndex !== -1) {
      const userInfo = withoutScheme.slice(0, atIndex);
      const colon = userInfo.indexOf(':');
      if (colon !== -1) {
        user = userInfo.slice(0, colon);
        password = userInfo.slice(colon + 1);
      } else if (userInfo) {
        user = userInfo;
      }
    }

    const hostPart = withoutScheme.slice(atIndex + 1);
    const hostOnly = hostPart.split('/')[0].split(':')[0];
    if (hostOnly) host = hostOnly;
  }

  return { host: host.trim(), user, password };
}

/* ------------------------------------------------------------------ *
 * Snapshot
 * ------------------------------------------------------------------ */

/**
 * Kameradan bitta kadrni yuklab olib, cache'dagi fayl uri'sini qaytaradi.
 * Muvaffaqiyatsiz bo'lsa xato (Error) tashlaydi.
 */
export async function captureCameraSnapshot(target: CameraTarget): Promise<string> {
  if (!target.host) {
    throw new Error(t('camera.errNoIp'));
  }

  const errors: string[] = [];

  for (const path of SNAPSHOT_PATHS) {
    const destination = `${FileSystem.cacheDirectory}rtsp_capture_${Date.now()}.jpg`;
    try {
      const uri = await downloadSnapshot(target, path, destination);
      if (uri) {
        console.log(`[CameraSnapshot] Rasm olindi: ${path}`);
        return uri;
      }
      errors.push(`${path}: mos rasm qaytmadi`);
    } catch (e: any) {
      errors.push(`${path}: ${e?.message ?? e}`);
    }
    await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});
  }

  console.warn('[CameraSnapshot] Barcha urinishlar muvaffaqiyatsiz:\n' + errors.join('\n'));
  throw new Error(t('camera.errSnapshot', { host: target.host }));
}

async function downloadSnapshot(
  target: CameraTarget,
  path: string,
  destination: string
): Promise<string | null> {
  const url = `http://${target.host}${path}`;
  const headers: Record<string, string> = {};

  // 1-qadam: challenge olish uchun autentifikatsiyasiz so'rov.
  const probe = await fetchWithTimeout(url);

  if (probe.status === 401) {
    const challenge =
      probe.headers.get('www-authenticate') || probe.headers.get('WWW-Authenticate');
    if (!challenge) return null;
    headers.Authorization = buildAuthorizationHeader(challenge, 'GET', path, target);
  } else if (probe.status === 404) {
    return null;
  } else if (!probe.ok) {
    return null;
  }

  // 2-qadam: rasmni faylga yuklab olish (binary, base64'siz).
  const result = await FileSystem.downloadAsync(url, destination, { headers });
  if (result.status !== 200) {
    return null;
  }

  const info = await FileSystem.getInfoAsync(result.uri);
  if (!info.exists || !info.size || info.size < 1024) {
    return null;
  }

  return result.uri;
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { method: 'GET', signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ *
 * HTTP autentifikatsiya (Digest / Basic)
 * ------------------------------------------------------------------ */

function buildAuthorizationHeader(
  challenge: string,
  method: string,
  uri: string,
  target: CameraTarget
): string {
  if (/^\s*basic/i.test(challenge)) {
    return `Basic ${base64Encode(`${target.user}:${target.password}`)}`;
  }
  return buildDigestHeader(challenge, method, uri, target);
}

function buildDigestHeader(
  challenge: string,
  method: string,
  uri: string,
  target: CameraTarget
): string {
  const param = (key: string) => {
    const match = new RegExp(`${key}="?([^",]+)"?`, 'i').exec(challenge);
    return match ? match[1] : '';
  };

  const realm = param('realm');
  const nonce = param('nonce');
  const opaque = param('opaque');
  const qopRaw = param('qop');
  const qop = qopRaw.includes('auth') ? 'auth' : qopRaw;

  const ha1 = md5(`${target.user}:${realm}:${target.password}`);
  const ha2 = md5(`${method}:${uri}`);
  const nc = '00000001';
  const cnonce = md5(`${Date.now()}:${Math.random()}`);

  const response = qop
    ? md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`)
    : md5(`${ha1}:${nonce}:${ha2}`);

  let header =
    `Digest username="${target.user}", realm="${realm}", nonce="${nonce}", ` +
    `uri="${uri}", cnonce="${cnonce}", nc=${nc}, response="${response}"`;
  if (qop) header += `, qop="${qop}"`;
  if (opaque) header += `, opaque="${opaque}"`;
  return header;
}

/* ------------------------------------------------------------------ *
 * MD5 (RFC 1321) — Digest auth uchun kerak, RN'da tayyor MD5 yo'q.
 * ------------------------------------------------------------------ */

const MD5_SHIFTS = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_SINE = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0
);

export function md5(input: string): string {
  const message = utf8Bytes(input);
  const bitLength = message.length * 8;

  const paddedLength = (((message.length + 8) >> 6) + 1) << 6;
  const padded = new Uint8Array(paddedLength);
  padded.set(message);
  padded[message.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLength - 8, bitLength >>> 0, true);
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 4294967296), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < paddedLength; offset += 64) {
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i++) {
      let f: number;
      let g: number;

      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }

      const sum = (f + a + MD5_SINE[i] + view.getUint32(offset + g * 4, true)) >>> 0;
      const shift = MD5_SHIFTS[i];

      a = d;
      d = c;
      c = b;
      b = (b + (((sum << shift) | (sum >>> (32 - shift))) >>> 0)) >>> 0;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  return [a0, b0, c0, d0].map(toLittleEndianHex).join('');
}

function toLittleEndianHex(value: number): string {
  let hex = '';
  for (let i = 0; i < 4; i++) {
    hex += ((value >>> (i * 8)) & 0xff).toString(16).padStart(2, '0');
  }
  return hex;
}

function utf8Bytes(input: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i);

    if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        i++;
      }
    }

    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Encode(input: string): string {
  const bytes = utf8Bytes(input);
  let output = '';

  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];

    output += BASE64_ALPHABET[b0 >> 2];
    output += BASE64_ALPHABET[((b0 & 0x03) << 4) | ((b1 ?? 0) >> 4)];
    output += b1 === undefined ? '=' : BASE64_ALPHABET[((b1 & 0x0f) << 2) | ((b2 ?? 0) >> 6)];
    output += b2 === undefined ? '=' : BASE64_ALPHABET[b2 & 0x3f];
  }

  return output;
}
