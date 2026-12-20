import { ConfigError } from "@theholocron/kyber/config";

import type { PreviewDomainPattern } from "./preview-domain-pattern.type.js";

/** The longest a hostname may be, in characters. */
export const MAX_HOSTNAME = 253;
/** The longest a DNS label may be, in characters. */
export const MAX_LABEL = 63;

const LITERAL_LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * Checks the `previewDomain` option of a `deployment` provider: one host with `<branch-slug>` once in its first label
 * (and `<app>` if it wants the app's name there), then a literal zone of at least two labels. The zone is where a
 * preview domain is ever made or removed, so it has no placeholder.
 *
 * @param value - The option's value, any shape (a config is untyped).
 * @param path - Where the option lives, for the message (`providers.deployment[0].previewDomain`).
 * @throws {ConfigError} Naming `path` and the reason, for anything that is not a usable pattern.
 */
export function previewDomainPattern(value: unknown, path = "previewDomain"): PreviewDomainPattern {
	const refuse = (reason: string): never => {
		throw new ConfigError(`${path}: ${reason}`);
	};
	if (typeof value !== "string" || value === "") {
		return refuse(`a pattern like "<branch-slug>-<app>.preview.example.dev", got ${JSON.stringify(value)}`);
	}
	const [label = "", ...rest] = value.split(".");
	if (rest.length < 2) {
		return refuse(`${JSON.stringify(value)} needs a first label and a zone of at least two labels`);
	}
	if (value.length > MAX_HOSTNAME)
		return refuse(`${JSON.stringify(value)} is longer than ${MAX_HOSTNAME} characters`);
	if (value !== value.toLowerCase()) return refuse(`${JSON.stringify(value)} must be lowercase`);
	if (label.split("<branch-slug>").length !== 2) {
		return refuse(`${JSON.stringify(value)} must have <branch-slug> exactly once, in its first label`);
	}
	if (label.split("<app>").length > 2) return refuse("<app> may appear once");
	const text = label.replace(/<branch-slug>|<app>/g, "");
	if (text.includes("<") || text.includes(">")) {
		return refuse(`${JSON.stringify(value)} has a placeholder other than <branch-slug> and <app>`);
	}
	if (!/^[a-z0-9-]*$/.test(text) || label.startsWith("-") || label.endsWith("-")) {
		return refuse(`its first label ${JSON.stringify(label)} may hold only a-z, 0-9, - and the placeholders`);
	}
	for (const part of rest) {
		if (!LITERAL_LABEL.test(part) || part.length > MAX_LABEL) {
			return refuse(
				`the zone label ${JSON.stringify(part)} must be literal a-z, 0-9 and -, at most ${MAX_LABEL} characters`
			);
		}
	}
	return { pattern: value, label, zone: rest.join(".") };
}
