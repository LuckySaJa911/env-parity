import { parseEnv } from './parse.js';

/**
 * Compare the text of a reference file (usually .env.example) with the text
 * of a real env file (usually .env).
 *
 * Values are never returned, only key names, so the report is safe to print
 * in CI logs.
 *
 * @param {string} exampleText
 * @param {string} envText
 * @param {{ treatBlankAsMissing?: boolean, strict?: boolean }} [options]
 * @returns {{
 *   missing: string[],
 *   blank: string[],
 *   extra: string[],
 *   total: number,
 *   ok: boolean
 * }}
 */
export function compareEnv(exampleText, envText, options = {}) {
  const { treatBlankAsMissing = true, strict = false } = options;

  const example = parseEnv(exampleText);
  const actual = parseEnv(envText);

  const missing = [];
  const blank = [];
  const extra = [];

  for (const [key, exampleValue] of example) {
    if (!actual.has(key)) {
      missing.push(key);
      continue;
    }
    if (treatBlankAsMissing && actual.get(key) === '' && exampleValue !== '') {
      blank.push(key);
    }
  }

  for (const key of actual.keys()) {
    if (!example.has(key)) extra.push(key);
  }

  missing.sort();
  blank.sort();
  extra.sort();

  return {
    missing,
    blank,
    extra,
    total: example.size,
    ok: missing.length === 0 && blank.length === 0 && (!strict || extra.length === 0),
  };
}
