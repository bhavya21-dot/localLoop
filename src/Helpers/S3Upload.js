import CryptoJS from 'crypto-js';
import { config as configureBlobUpload } from 'react-native-blob-util';
import { CONST } from '../Config';

/* ----------------------------------------------------------------
CREDENTIAL DECRYPTION & CACHING
-------------------------------------------------------------------*/

export const decryptAES256WithBase64Key = (base64Input, base64Password) => {
  const raw = CryptoJS.enc.Base64.parse(base64Input).toString(
    CryptoJS.enc.Latin1,
  );

  if (raw.length < 18 + 16 || raw.slice(-18, -16) !== '::') {
    throw new Error('Invalid encrypted value. Expected base64(ciphertext::iv)');
  }
  const ciphertext = CryptoJS.enc.Latin1.parse(raw.slice(0, -18));
  const iv = CryptoJS.enc.Latin1.parse(raw.slice(-16));

  const key = CryptoJS.SHA256(CryptoJS.enc.Base64.parse(base64Password));
  const decrypted = CryptoJS.AES.decrypt({ ciphertext }, key, {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });

  const text = CryptoJS.enc.Utf8.stringify(decrypted);
  if (!text)
    throw new Error('Decryption returned empty result (wrong key or format).');
  return text;
};

let cachedCreds = { cacheKey: null, value: null };
export const getMediaCredentials = config => {
  const cacheKey = `${config.mk}|${config.ak}|${config.sk}`;
  if (cachedCreds.cacheKey === cacheKey) return cachedCreds.value;
  const value = {
    accessKeyId: decryptAES256WithBase64Key(config.ak, config.mk),
    secretAccessKey: decryptAES256WithBase64Key(config.sk, config.mk),
  };
  cachedCreds = { cacheKey, value };
  return value;
};

/* ----------------------------------------------------------------
AWS SIGNATURE V4 & URL HELPERS
-------------------------------------------------------------------*/

const hmac = (key, msg) => CryptoJS.HmacSHA256(msg, key);
const sha256Hex = msg => CryptoJS.SHA256(msg).toString(CryptoJS.enc.Hex);
const enc = s =>
  encodeURIComponent(s).replace(
    /[!'()*]/g,
    c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );

export const buildPresignedUrl = ({
  method = 'PUT',
  bucket,
  region,
  key,
  accessKeyId,
  secretAccessKey,
  expires = 300,
  now = new Date(),
  host = `${bucket}.s3.${region}.amazonaws.com`,
}) => {
  const service = 's3';
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${region}/${service}/aws4_request`;

  const query = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expires),
    'X-Amz-SignedHeaders': 'host',
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map(k => `${enc(k)}=${enc(query[k])}`)
    .join('&');
  const canonicalUri = `/${key.split('/').map(enc).join('/')}`;

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = hmac(kSigning, stringToSign).toString(CryptoJS.enc.Hex);

  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
};

const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  gif: 'image/gif',
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  '3gp': 'video/3gpp',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
};

const guessType = (path, mime) => {
  // Only trust a real "type/subtype" value (some pickers send just "video"
  // or "image" in `type`).
  if (typeof mime === 'string' && mime.includes('/')) return mime;
  const cleanPath = path.split(/[?#]/, 1)[0];
  const ext = cleanPath.split('.').pop()?.toLowerCase();
  return MIME_BY_EXT[ext] || 'application/octet-stream';
};

// react-native-blob-util wants a plain filesystem path, not a file:// URI,
// and picker paths can be percent-encoded.
const toFsPath = uri => {
  let p = String(uri).split(/[?#]/, 1)[0];
  if (/^file:\/\//i.test(p)) p = p.replace(/^file:\/\//i, '');
  try {
    p = decodeURI(p);
  } catch (e) {
    // keep as is
  }
  return p;
};

/* ----------------------------------------------------------------
S3 UPLOAD & MEDIA URI RESOLUTION
-------------------------------------------------------------------*/

export const uploadImage = async ({ image, folder, config, media }) => {
  const imagePath = image?.path || image?.uri;
  const fileName = imagePath?.split(/[?#]/, 1)[0]?.split(/[\\/]/).pop();
  const folderPath = String(media?.[folder] ?? folder ?? '').replace(
    /^\/+|\/+$/g,
    '',
  );

  if (!imagePath || !fileName) {
    throw new Error('Image path is required for S3 upload');
  }
  if (!/^(file:\/\/|\/)/i.test(imagePath)) {
    // ph://, content://, assets-library:// etc. cannot be streamed as a file.
    throw new Error(
      `Unsupported media path (${imagePath.slice(
        0,
        20,
      )}...). Need a local file path.`,
    );
  }
  if (!folderPath) {
    throw new Error('S3 folder is required for image upload');
  }
  if (!config || !media?.bucket_name || !media?.bucket_region) {
    throw new Error('S3 media configuration is incomplete');
  }

  const key = `${folderPath}/${fileName}`;
  const { accessKeyId, secretAccessKey } = getMediaCredentials(config);

  const putUrl = buildPresignedUrl({
    bucket: media.bucket_name,
    region: media.bucket_region,
    key,
    accessKeyId,
    secretAccessKey,
  });

  const contentType = guessType(imagePath, image?.mime || image?.type);
  const fsPath = toFsPath(imagePath);

  const sendOnce = url =>
    configureBlobUpload({ timeout: 10 * 60 * 1000 }).fetch(
      'PUT',
      url,
      { 'Content-Type': contentType },
      { file: fsPath },
    );

  let response;
  try {
    response = await sendOnce(putUrl);
  } catch (firstError) {
    // "Broken pipe" / connection reset: the connection dropped mid-upload.
    // Retry once with a freshly signed URL before giving up.
    console.log('S3 upload network error, retrying:', {
      key,
      contentType,
      fsPath,
      message: firstError?.message,
    });
    const retryUrl = buildPresignedUrl({
      bucket: media.bucket_name,
      region: media.bucket_region,
      key,
      accessKeyId,
      secretAccessKey,
    });
    response = await sendOnce(retryUrl);
  }

  const status = response?.info?.().status ?? response?.respInfo?.status;
  if (status < 200 || status >= 300) {
    const body = await response.text();
    console.log('S3 upload failed', { key, contentType, fsPath, status, body });
    throw new Error(`S3 upload failed (${status}): ${body}`);
  }

  return fileName;
};

export const resolveMediaUri = (fileName, mediaBaseUrl, config, folderKey) => {
  if (!fileName) return null;
  const str = String(fileName).trim();
  if (!str) return null;

  if (/^https?:\/\//i.test(str)) {
    return str;
  }
  if (/^content:\/\//i.test(str)) {
    return str;
  }

  const isBundleFileUri = /^file:\/\//i.test(str) && /\.app\//i.test(str);
  if (/^file:\/\//i.test(str) && !isBundleFileUri) {
    return str;
  }

  const isObj = typeof mediaBaseUrl === 'object' && mediaBaseUrl !== null;
  const folder = String(
    (isObj && folderKey && mediaBaseUrl[folderKey]) || folderKey || '',
  )
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
  let cleanName = str.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');

  if (isBundleFileUri) {
    const decodedPath = decodeURIComponent(cleanName);
    const folderMarker = folder ? `${folder}/` : '';
    const markerIndex = folderMarker
      ? decodedPath.lastIndexOf(folderMarker)
      : -1;
    if (markerIndex >= 0) {
      cleanName = decodedPath.slice(markerIndex + folderMarker.length);
    } else if (folder) {
      const segments = decodedPath.split('/');
      cleanName = segments.slice(-1).join('/');
    } else {
      return null;
    }
  }

  if (!cleanName) return null;
  while (folder && cleanName.startsWith(`${folder}/`)) {
    cleanName = cleanName.slice(folder.length + 1);
  }
  if (!cleanName) return null;

  const key = [folder, cleanName].filter(Boolean).join('/');

  const bucket = isObj ? mediaBaseUrl.bucket_name : null;
  const region = isObj ? mediaBaseUrl.bucket_region : null;

  if (config && bucket && region && key) {
    try {
      const { accessKeyId, secretAccessKey } = getMediaCredentials(config);
      return buildPresignedUrl({
        method: CONST.METHODS.GET,
        bucket,
        region,
        key,
        accessKeyId,
        secretAccessKey,
        expires: 3600,
      });
    } catch (err) {
      console.log('Search media signing error:', err);
    }
  }

  const base = String(
    (isObj ? mediaBaseUrl.baseUrl : mediaBaseUrl) || '',
  ).replace(/\/+$/, '');
  return [base, key].filter(Boolean).join('/');
};
