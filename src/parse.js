const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_.]*$/;

function unquote(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * Turn the text of a .env file into a Map of key -> value.
 * Comments, blank lines, `export ` prefixes, quoted values and trailing
 * comments after a quoted value are handled. Anything that is not a
 * `KEY=value` line is ignored rather than treated as an error.
 */
export function parseEnv(text) {
  const vars = new Map();

  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;

    const body = line.startsWith('export ') ? line.slice('export '.length).trim() : line;
    const equals = body.indexOf('=');
    if (equals < 0) continue;

    const key = body.slice(0, equals).trim();
    if (!KEY_PATTERN.test(key)) continue;

    vars.set(key, unquote(body.slice(equals + 1).trim()));
  }

  return vars;
}
