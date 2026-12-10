'use strict';

var crypto = require('crypto');

function hashPassword(password) {
  var salt = crypto.randomBytes(16).toString('hex');
  var derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return salt + ':' + derived;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || storedHash.indexOf(':') === -1) {
    return false;
  }
  var parts = storedHash.split(':');
  var salt = parts[0];
  var keyHex = parts[1];
  var derived = crypto.scryptSync(String(password), salt, 64);
  var keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function base64UrlEncode(input) {
  var buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  var pad = 4 - (str.length % 4);
  var padded = str + (pad < 4 ? '='.repeat(pad) : '');
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

function signToken(payload, secret, ttlSeconds) {
  var now = Math.floor(Date.now() / 1000);
  var fullPayload = Object.assign({}, payload, {
    iat: now,
    exp: now + (ttlSeconds || 86400),
  });
  var header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  var body = base64UrlEncode(JSON.stringify(fullPayload));
  var sig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(header + '.' + body).digest()
  );
  return header + '.' + body + '.' + sig;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  var parts = token.split('.');
  if (parts.length !== 3) return null;

  var header = parts[0];
  var body = parts[1];
  var sig = parts[2];

  var expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(header + '.' + body).digest()
  );

  var sigBuf = Buffer.from(sig);
  var expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    var payload = JSON.parse(base64UrlDecode(body));
    var now = Math.floor(Date.now() / 1000);
    if (payload.exp && now > payload.exp) return null;
    return payload;
  } catch (err) {
    return null;
  }
}

module.exports = {
  hashPassword: hashPassword,
  verifyPassword: verifyPassword,
  signToken: signToken,
  verifyToken: verifyToken,
};
