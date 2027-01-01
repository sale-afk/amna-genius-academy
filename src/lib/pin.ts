const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer)
/** PBKDF2 memperlahankan tekaan. PIN 4 digit melindungi daripada kanak-kanak, bukan daripada penceroboh peranti. */
export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder()
  if (!crypto.subtle) { let h = 5381; for (const c of salt + pin) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return 'x' + h.toString(16) }
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256))
}
