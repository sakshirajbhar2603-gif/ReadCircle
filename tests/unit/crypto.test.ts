import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  hashCode,
  hashSecret,
  signSessionToken,
  verifyCodeHash,
  verifySecret,
  verifySessionToken,
} from '../../server/utils/crypto.ts';

describe('crypto utilities', () => {
  it('hashes and verifies secrets with scrypt', () => {
    const hash = hashSecret('ReadCircle#2026');
    assert.ok(hash.includes(':'));
    assert.equal(verifySecret('ReadCircle#2026', hash), true);
    assert.equal(verifySecret('wrong-password', hash), false);
    assert.equal(verifySecret('anything', 'malformed'), false);
  });

  it('hashes and verifies verification/reset codes safely', () => {
    const hashed = hashCode('482910');
    assert.equal(verifyCodeHash('482910', hashed), true);
    assert.equal(verifyCodeHash('000000', hashed), false);
  });

  it('signs and verifies session tokens and rejects tampering', () => {
    const token = signSessionToken({ uid: 'user_aanya', role: 'reader', modUnlocked: false });
    const parsed = verifySessionToken(token);
    assert.ok(parsed);
    assert.equal(parsed.uid, 'user_aanya');
    assert.equal(parsed.role, 'reader');
    assert.equal(parsed.modUnlocked, false);
    assert.ok(parsed.jti.length > 0);

    const [encoded, sig] = token.split('.');
    const tamperedSig = `${sig.slice(0, -1)}${sig.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(verifySessionToken(`${encoded}.${tamperedSig}`), null);
    assert.equal(verifySessionToken('invalid.token'), null);
  });
});
