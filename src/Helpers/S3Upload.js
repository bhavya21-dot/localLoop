import CryptoJS from 'crypto-js';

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

const guessType = (path, mime) => {
  if (mime) return mime;
  const ext = path.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'heic') return 'image/heic';
  return 'image/jpeg';
};

export const uploadImage = async ({ image, folder, config, media }) => {
  const fileName = image.path.split('/').pop() || `${Date.now()}.jpg`;
  const key = `${media[folder]}/${fileName}`;
  const { accessKeyId, secretAccessKey } = getMediaCredentials(config);

  const putUrl = buildPresignedUrl({
    bucket: media.bucket_name,
    region: media.bucket_region,
    key,
    accessKeyId,
    secretAccessKey,
  });

  const blob = await (await fetch(image.path)).blob();
  const response = await fetch(putUrl, {
    method: 'PUT',
    headers: { 'Content-Type': guessType(image.path, image.mime) },
    body: blob,
  });

  if (!response.ok) {
    throw new Error(
      `S3 upload failed (${response.status}): ${await response.text()}`,
    );
  }
  return fileName;
};

export const resolveMediaUri = (fileName, mediaBaseUrl, config, folderKey) => {
  if (!fileName) return null;
  const str = String(fileName);

  if (
    str.startsWith('http://') ||
    str.startsWith('https://') ||
    str.startsWith('file://') ||
    str.startsWith('content://')
  ) {
    return str;
  }

  const isObj = typeof mediaBaseUrl === 'object' && mediaBaseUrl !== null;
  const folder = String(
    (isObj && mediaBaseUrl[folderKey]) || folderKey || '',
  ).replace(/^\/+|\/+$/g, '');
  const cleanName = str.replace(/^\/+/, '');
  const key = [folder, cleanName].filter(Boolean).join('/');

  const bucket = isObj ? mediaBaseUrl.bucket_name : null;
  const region = isObj ? mediaBaseUrl.bucket_region : null;

  if (config && bucket && region && key) {
    try {
      const { accessKeyId, secretAccessKey } = getMediaCredentials(config);
      return buildPresignedUrl({
        method: 'GET',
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
