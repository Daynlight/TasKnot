import * as crypto from 'crypto';
import { ValueTransformer } from 'typeorm';

const algorithm = 'aes-256-cbc';
const secretKey = crypto
  .createHash('sha256')
  .update(process.env.DB_ENCRYPT)
  .digest();

const fixedIv = Buffer.alloc(16, 0);

function encryptWith(iv: Buffer, value: string): string {
  const cipher = crypto.createCipheriv(algorithm, secretKey, iv);
  let encrypted = cipher.update(value, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(value: string): string {
  if (!value || !value.includes(':')) return value;
  try {
    const [ivHex, encryptedHex] = value.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(algorithm, secretKey, iv);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (e) {
    return value; // not encrypted (e.g. old plaintext row)
  }
}

/** Deterministic: same input gives same output. Use for columns you query by (email). */
export const encryption: ValueTransformer = {
  to(value: string): string {
    if (!value) return value;
    return encryptWith(fixedIv, value);
  },
  from: decrypt,
};

/** Random IV per value: stronger, but cannot be used in WHERE. Use for free text. */
export const encryptionRandom: ValueTransformer = {
  to(value: string): string {
    if (!value) return value;
    return encryptWith(crypto.randomBytes(16), value);
  },
  from: decrypt,
};
