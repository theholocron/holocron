import { ConfigError } from "@theholocron/kyber/config";

/**
 * Checks the base URL `open requests --url` puts in front of the requests, before anything is read or written, so a
 * secret that a request sends (a bypass header, a signature) never goes to a host the config did not name.
 *
 * The URL must be `https`, carry no user name or password, no port, no query and no fragment, and its host must be one
 * of `domains` or a subdomain of one (`api.rando-id.dev` is under `rando-id.dev`; `evilrando-id.dev` is not). A path is
 * kept, without a trailing slash.
 *
 * @param value - The URL as typed.
 * @param domains - The domains the host may be, or be under.
 * @returns The URL to use: its origin and path, lower-cased host, no trailing slash.
 * @throws {ConfigError} Saying what is wrong, never repeating a userinfo part (it could be a secret).
 */
export function validateOpenUrl(value: string, domains: readonly string[]): string {
	const refuse = (reason: string): never => {
		throw new ConfigError(`--url is refused: ${reason}`);
	};
	if (domains.length === 0) return refuse("this workspace names no domain a URL may be under (set `baseUrlDomains`)");
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return refuse("it is not a URL");
	}
	if (url.protocol !== "https:") return refuse("only https is allowed");
	if (url.username !== "" || url.password !== "") return refuse("it must not carry a user name or password");
	if (url.port !== "") return refuse("it must not name a port");
	if (url.search !== "" || url.hash !== "") return refuse("it must not carry a query or a fragment");
	const host = url.hostname.toLowerCase();
	const allowed = domains.map((domain) => domain.toLowerCase());
	if (!allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
		return refuse(`${host} is not under ${allowed.join(", ")}`);
	}
	return `${url.origin}${url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, "")}`;
}
