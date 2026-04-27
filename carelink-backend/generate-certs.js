/**
 * generate-certs.js
 * Ejecutar UNA SOLA VEZ: node generate-certs.js
 *
 * Genera certificados SSL autofirmados y claves VAPID
 * usando SOLO módulos built-in de Node.js — sin openssl, sin dependencias externas.
 * Compatible con Windows, macOS y Linux.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CERTS_DIR = path.join(__dirname, 'certs');
const KEY_PATH = path.join(CERTS_DIR, 'key.pem');
const CERT_PATH = path.join(CERTS_DIR, 'cert.pem');
const ENV_PATH = path.join(__dirname, '.env');

if (!fs.existsSync(CERTS_DIR)) {
  fs.mkdirSync(CERTS_DIR, { recursive: true });
}

// ─── Certificados SSL ─────────────────────────────────────────────────────────
if (!fs.existsSync(KEY_PATH) || !fs.existsSync(CERT_PATH)) {
  console.log('🔐 Generando certificados SSL autofirmados...');

  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const certDer = buildSelfSignedCert(privateKey, publicKey);
  const certPem = derToPem(certDer, 'CERTIFICATE');

  fs.writeFileSync(KEY_PATH, privateKey, 'utf8');
  fs.writeFileSync(CERT_PATH, certPem, 'utf8');

  console.log('✅ Certificados guardados en ./certs/');
} else {
  console.log('ℹ️  Los certificados ya existen, omitiendo...');
}

// ─── Claves VAPID ─────────────────────────────────────────────────────────────
const envActual = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, 'utf8') : '';

if (!envActual.includes('VAPID_PUBLIC_KEY')) {
  console.log('\n🔑 Generando claves VAPID...');

  const { publicKey, privateKey } = generateVapidKeys();

  // Añadir al .env existente sin borrar lo que ya hay (tus variables de BD, etc.)
  const lineasNuevas = `
# ─── Web Push Notifications ───────────────────────────────────────
VAPID_PUBLIC_KEY=${publicKey}
VAPID_PRIVATE_KEY=${privateKey}
VAPID_EMAIL=mailto:teresapm2112@gmail.com
`;

  fs.appendFileSync(ENV_PATH, lineasNuevas, 'utf8');

  console.log('✅ Claves VAPID añadidas a tu .env existente');
  console.log('\n📋 VAPID_PUBLIC_KEY (anótala, la necesitarás en el frontend):');
  console.log(`   ${publicKey}\n`);
} else {
  console.log('ℹ️  Las claves VAPID ya existen en .env, omitiendo...');
}

console.log('\n🚀 Listo. Ahora sigue con el Paso 3 del README.\n');


// ═══════════════════════════════════════════════════════════════════════════════
// Funciones auxiliares
// ═══════════════════════════════════════════════════════════════════════════════

function generateVapidKeys() {
  const { publicKey: pubDer, privateKey: privDer } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'der' },
  });

  const toBase64url = (buf) =>
    Buffer.from(buf).toString('base64')
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

  return {
    publicKey: toBase64url(pubDer.slice(27)),
    privateKey: toBase64url(privDer.slice(36, 68)),
  };
}

function buildSelfSignedCert(privateKeyPem, publicKeyPem) {
  const now = new Date();
  const notBefore = new Date(now);
  const notAfter = new Date(now);
  notAfter.setFullYear(notAfter.getFullYear() + 1);

  const pubKeyDer = pemToDer(publicKeyPem);

  const tbs = encodeSequence([
    encodeInteger(Buffer.from([0x01])),
    encodeSha256WithRSA(),
    encodeName('localhost'),
    encodeValidity(notBefore, notAfter),
    encodeName('localhost'),
    Buffer.from(pubKeyDer),
  ]);

  const signer = crypto.createSign('SHA256');
  signer.update(tbs);
  signer.end();
  const signature = signer.sign(privateKeyPem);

  return encodeSequence([tbs, encodeSha256WithRSA(), encodeBitString(signature)]);
}

function encodeLength(len) {
  if (len < 0x80) return Buffer.from([len]);
  if (len < 0x100) return Buffer.from([0x81, len]);
  return Buffer.from([0x82, (len >> 8) & 0xff, len & 0xff]);
}
function encodeTLV(tag, value) {
  const v = Buffer.isBuffer(value) ? value : Buffer.from(value);
  return Buffer.concat([Buffer.from([tag]), encodeLength(v.length), v]);
}
function encodeSequence(items) {
  return encodeTLV(0x30, Buffer.concat(items.map((i) => Buffer.isBuffer(i) ? i : Buffer.from(i))));
}
function encodeInteger(buf) {
  const data = (buf[0] & 0x80) ? Buffer.concat([Buffer.from([0x00]), buf]) : buf;
  return encodeTLV(0x02, data);
}
function encodeBitString(buf) {
  return encodeTLV(0x03, Buffer.concat([Buffer.from([0x00]), buf]));
}
function encodeOID(oid) {
  const parts = oid.split('.').map(Number);
  const bytes = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let val = parts[i];
    const chunk = [val & 0x7f];
    val >>= 7;
    while (val > 0) { chunk.unshift((val & 0x7f) | 0x80); val >>= 7; }
    bytes.push(...chunk);
  }
  return encodeTLV(0x06, Buffer.from(bytes));
}
function encodeSha256WithRSA() {
  return encodeSequence([encodeOID('1.2.840.113549.1.1.11'), Buffer.from([0x05, 0x00])]);
}
function encodeUtf8String(str) { return encodeTLV(0x0c, Buffer.from(str, 'utf8')); }
function encodeName(cn) {
  return encodeSequence([encodeTLV(0x31, encodeSequence([encodeOID('2.5.4.3'), encodeUtf8String(cn)]))]);
}
function encodeGeneralizedTime(date) {
  const p = (n) => String(n).padStart(2, '0');
  const s = `${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}Z`;
  return encodeTLV(0x18, Buffer.from(s, 'ascii'));
}
function encodeValidity(nb, na) {
  return encodeSequence([encodeGeneralizedTime(nb), encodeGeneralizedTime(na)]);
}
function pemToDer(pem) {
  return Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, ''), 'base64');
}
function derToPem(der, label) {
  const lines = Buffer.from(der).toString('base64').match(/.{1,64}/g).join('\n');
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----\n`;
}
