import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export function getPackageDir(packageName: string) {
  return path.dirname(require.resolve(`${packageName}/package.json`));
}

export function getPackageVersion(packageName: string) {
  const manifest = require(`${packageName}/package.json`) as {
    version: string;
  };
  return manifest.version;
}

export function getOwnTemplatesDir() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'templates');
}
