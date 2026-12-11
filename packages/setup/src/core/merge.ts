import { isJsonObject } from './fsUtils.js';

import type { IJsonObject, TJsonValue } from './types.js';

function mergeArrays(existing: TJsonValue[], incoming: TJsonValue[]) {
  const seen = new Set(existing.map((item) => JSON.stringify(item)));
  const additions = incoming.filter((item) => !seen.has(JSON.stringify(item)));
  return [...existing, ...additions];
}

export function mergeJson(existing: TJsonValue, incoming: TJsonValue): TJsonValue {
  if (Array.isArray(existing) && Array.isArray(incoming)) return mergeArrays(existing, incoming);
  if (!isJsonObject(existing) || !isJsonObject(incoming)) return existing;

  const merged: IJsonObject = { ...existing };
  for (const [key, incomingValue] of Object.entries(incoming)) {
    merged[key] = key in existing ? mergeJson(existing[key], incomingValue) : incomingValue;
  }
  return merged;
}

export function containsJson(existing: TJsonValue, incoming: TJsonValue): boolean {
  if (Array.isArray(existing) && Array.isArray(incoming)) {
    const existingItems = new Set(existing.map((item) => JSON.stringify(item)));
    return incoming.every((item) => existingItems.has(JSON.stringify(item)));
  }
  if (isJsonObject(existing) && isJsonObject(incoming)) {
    return Object.entries(incoming).every(
      ([key, incomingValue]) => key in existing && containsJson(existing[key], incomingValue),
    );
  }
  return existing === incoming;
}
