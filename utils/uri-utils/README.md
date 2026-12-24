# `@theholocron/uri-utils`

URL, search parameter and CORS origin utilities.

## Installation

```bash
pnpm add @theholocron/uri-utils
```

## Usage

```typescript
import { getParam } from "@theholocron/uri-utils";

const url = "https://example.com/search?q=hello&page=2";

getParam(url, "q"); // "hello"
getParam(url, "page"); // "2"
getParam(url, "sort"); // null
```

### `getParam(url, param)`

Extracts a single query parameter from a URL string. Returns the parameter value as a string, `null` if the parameter is not present, or `""` if the URL has no query string.

### CORS origin allow-lists

Match a request's `Origin` against exact origins plus wildcard patterns, so every pull-request preview of an app is allowed without listing it.

```typescript
import { isAllowedOrigin, parseList, patternToRegExp } from "@theholocron/uri-utils";

const exact = parseList(process.env.CORS_ALLOWED_ORIGINS); // "http://localhost:3000, https://app.example.dev"
const patterns = parseList(process.env.CORS_ALLOWED_ORIGIN_PATTERNS).map(patternToRegExp); // "https://*-web.example.dev"

isAllowedOrigin("http://localhost:3000", exact, patterns); // true
isAllowedOrigin("https://pr-1-web.example.dev", exact, patterns); // true
isAllowedOrigin("https://a.b-web.example.dev", exact, patterns); // false: `*` never crosses a dot
isAllowedOrigin(null, exact, patterns); // false
```

### `parseList(value, fallback?)`

Splits a comma-separated list, trims each item and drops blanks. An unset `value` uses `fallback` (default `""`).

### `patternToRegExp(pattern)`

Turns an origin pattern into an anchored, case-insensitive `RegExp`. `*` stands for one hostname label (`[a-z0-9-]+`), never a `/` or a `.`; every other regular expression character is matched literally.

### `isAllowedOrigin(origin, exact, patterns)`

`true` when `origin` is in `exact` or matches one of `patterns`. A missing or empty origin is never allowed.

## Documentation

Check out [The Holocron Archive](https://docs.theholocron.dev/holocron/utils/uri-utils/) for more information.
