import { readFile } from 'node:fs/promises';
import { specSource } from './spec-source.mjs';

let loaded: Promise<any> | undefined;

/** The OpenAPI document, read once per build. */
export function loadSpec(): Promise<any> {
  loaded ??= (async () => {
    if (/^https?:\/\//.test(specSource)) {
      const response = await fetch(specSource);
      if (!response.ok) throw new Error(`fetching ${specSource}: HTTP ${response.status}`);
      return response.json();
    }
    return JSON.parse(await readFile(specSource, 'utf8'));
  })();
  return loaded;
}
