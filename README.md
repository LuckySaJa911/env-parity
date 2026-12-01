# env-parity

Catch drift between `.env.example` and `.env` — without ever printing a secret.

Every project has a file that documents its environment variables and a file that holds them. They fall out of sync the moment someone adds a variable, renames one, or copies an old `.env` onto a new machine. `env-parity` compares the two and tells you which **key names** are missing, blank or extra. Values are never read into the report, so it is safe to run in CI and paste the output into a pull request.

No dependencies. Node 18 or newer.

## Install

```sh
npm install --save-dev env-parity
```

Or run it once without installing:

```sh
npx env-parity
```

## Usage

By default it compares `.env.example` against `.env`:

```sh
npx env-parity
```

```
No drift. 12 keys match .env.example.
```

When something is out of step:

```
.env.example -> .env

Missing (2)
  DATABASE_URL
  REDIS_URL

Blank (1)
  SMTP_HOST

Only in .env (1)
  DEBUG_LOCAL
  (informational - pass --strict to fail on these)
```

### Options

| Option | Meaning |
| --- | --- |
| `-e, --example <path>` | Reference file. Default `.env.example`. |
| `-E, --env <path>` | File to check. Default `.env`. |
| `--strict` | Treat keys that only exist in the checked file as drift. |
| `--json` | Machine-readable report on stdout. |
| `-h, --help` | Usage. |

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | No drift. |
| `1` | Drift found. |
| `2` | A file could not be read, or the arguments were wrong. |

That makes it a one-line CI check:

```yaml
- run: npx env-parity --example .env.example --env .env.ci
```

Or a pre-commit guard in `package.json`:

```json
{
  "scripts": {
    "check:env": "env-parity"
  }
}
```

## As a library

```js
import { compareEnv, parseEnv } from 'env-parity';

const result = compareEnv(
  'DATABASE_URL=\nPORT=3000\n',
  'PORT=3000\n'
);

console.log(result.missing); // ['DATABASE_URL']
console.log(result.ok);      // false
```

`compareEnv(exampleText, envText, { strict, treatBlankAsMissing })` returns:

```ts
{
  missing: string[]; // in the reference, absent from the file
  blank: string[];   // present, but empty while the reference has a value
  extra: string[];   // in the file, absent from the reference
  total: number;     // how many keys the reference declares
  ok: boolean;
}
```

`parseEnv(text)` returns a `Map<string, string>` and handles comments, blank lines, `export ` prefixes, single and double quotes, and `\n` escapes inside double quotes.

## Limits

This is a small tool with a deliberately small job. It does not interpolate variables, does not merge multiple files, and does not know which values are valid — only which key names differ. It also does not read values into its output, which is the point.

## Contributing

Issues and pull requests are welcome. Please open an issue before a large change so we can agree on the shape of it.

```sh
git clone https://github.com/<you>/env-parity.git
cd env-parity
npm test
```

## License

MIT
