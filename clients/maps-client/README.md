# `@theholocron/maps-client`

A `MapsAdapter` type (`reverseGeocode`, `search`) and a [Nominatim](https://nominatim.org/release-docs/latest/api/Overview/)
(OpenStreetMap) implementation of it, over `@theholocron/http-client`. Another provider (Mapbox, Google) is a second
implementation of the same type.

## Installation

```bash
pnpm add @theholocron/maps-client
```

## Usage

```ts
import { createNominatimAdapter, type MapsAdapter } from "@theholocron/maps-client";

const maps: MapsAdapter = createNominatimAdapter({ userAgent: "my-app/1.0 (https://my-app.example)" });

const place = await maps.reverseGeocode({ lat: 39.78, lng: -89.65 }); // GeocodeResult | null
const matches = await maps.search("coffee shop"); // GeocodeResult[]
```

`userAgent` is required: Nominatim's usage policy asks for one that names your application. No credential is sent, and
in particular no `Authorization` header.

A failed response rejects with a `ProviderApiError` (re-exported here) whose `status` is the HTTP status, or `0` when no
response came back.

The public instance is rate limited (about one request a second) and is not meant for production traffic. Point `baseUrl`
at a self-hosted Nominatim for that.

## API

### `createNominatimAdapter(opts)`

| Option      | Type        | Description                                                          |
| ----------- | ----------- | -------------------------------------------------------------------- |
| `userAgent` | `string`    | Required. Sent as the `User-Agent` of every request.                 |
| `baseUrl`   | `string`    | Defaults to `https://nominatim.openstreetmap.org`.                   |
| `fetch`     | `fetch`     | Override for testing. Defaults to `globalThis.fetch`.                |
| `logger`    | `Logger`    | Request/response diagnostics. Defaults to a no-op.                   |
| `errors`    | `ErrorSink` | Receives transport failures and unexpected 5xx. Defaults to a no-op. |

### `MapsAdapter`

| Method                   | Returns                                  |
| ------------------------ | ---------------------------------------- |
| `reverseGeocode(coords)` | `GeocodeResult \| null` (`GET /reverse`) |
| `search(query)`          | `GeocodeResult[]` (`GET /search`)        |

A `GeocodeResult` is `{ name, address, coordinates: { lat, lng } }`.

## License

MIT
