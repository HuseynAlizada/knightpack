const KEY_PATTERN = /^[A-Z][A-Z0-9]*$/;

export function isValidKey(key: string) {
  return KEY_PATTERN.test(key);
}

export function parseKeyList(rawKeys: string) {
  return rawKeys
    .split(',')
    .map((key) => key.trim().toUpperCase())
    .filter(Boolean);
}

export function getInvalidKeys(keys: string[]) {
  return keys.filter((key) => !isValidKey(key));
}
