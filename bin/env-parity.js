#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import process from 'node:process';

import { compareEnv } from '../src/index.js';

const USAGE = `env-parity - compare a .env file against .env.example

Usage
  env-parity [options]

Options
  -e, --example <path>   Reference file (default: .env.example)
  -E, --env <path>       File to check (default: .env)
      --strict           Treat keys missing from the reference as drift
      --json             Print the report as JSON
  -h, --help             Show this message

Exit codes
  0  no drift
  1  drift found
  2  the files could not be read, or the arguments were wrong
`;

function parseArgs(argv) {
  const opts = {
    example: '.env.example',
    env: '.env',
    strict: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '-e' || arg === '--example') {
      const value = argv[i + 1];
      if (!value) throw new Error(`${arg} needs a path`);
      opts.example = value;
      i += 1;
    } else if (arg === '-E' || arg === '--env') {
      const value = argv[i + 1];
      if (!value) throw new Error(`${arg} needs a path`);
      opts.env = value;
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return opts;
}

function read(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Cannot read ${path} - does it exist?`);
    throw error;
  }
}

function heading(text) {
  return `\n${text}`;
}

function list(keys) {
  return keys.map((key) => `  ${key}`).join('\n');
}

function printReport(result, options) {
  const lines = [];

  if (result.missing.length === 0 && result.blank.length === 0 && result.extra.length === 0) {
    lines.push(`No drift. ${result.total} key${result.total === 1 ? '' : 's'} match ${options.example}.`);
    return { text: lines.join('\n'), failed: false };
  }

  lines.push(`${options.example} -> ${options.env}`);

  if (result.missing.length > 0) {
    lines.push(heading(`Missing (${result.missing.length})`));
    lines.push(list(result.missing));
  }

  if (result.blank.length > 0) {
    lines.push(heading(`Blank (${result.blank.length})`));
    lines.push(list(result.blank));
  }

  if (result.extra.length > 0) {
    lines.push(heading(`Only in ${options.env} (${result.extra.length})`));
    lines.push(list(result.extra));
    if (!options.strict) {
      lines.push('  (informational - pass --strict to fail on these)');
    }
  }

  return { text: lines.join('\n'), failed: !result.ok };
}

function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    console.error('');
    console.error(USAGE);
    return 2;
  }

  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  let result;
  try {
    result = compareEnv(read(options.example), read(options.env), { strict: options.strict });
  } catch (error) {
    console.error(error.message);
    return 2;
  }

  if (options.json) {
    console.log(JSON.stringify({ example: options.example, env: options.env, ...result }, null, 2));
    return result.ok ? 0 : 1;
  }

  const { text, failed } = printReport(result, options);
  (failed ? console.error : console.log)(text);
  return failed ? 1 : 0;
}

process.exit(main(process.argv.slice(2)));
