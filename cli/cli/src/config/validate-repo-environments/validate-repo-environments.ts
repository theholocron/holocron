import { ConfigError } from "@theholocron/kyber/config";

import type { RepoEnvironment } from "../config/index.js";

/** GitHub's limit on required reviewers of an Environment. */
export const MAX_REVIEWERS = 6;

/** GitHub's longest wait timer: 30 days, in minutes. */
export const MAX_WAIT_TIMER = 43_200;

const KEYS = new Set(["name", "reviewers", "waitTimer", "preventSelfReview"]);
const REVIEWER_KEYS = new Set(["type", "id"]);

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** Checks one reviewer of the Environment spelled `named`, and records it in `seen` so none is listed twice. */
function validateReviewer(raw: unknown, named: string, seen: Set<string>): void {
	if (!isObject(raw)) throw new ConfigError(`${named}: a reviewer must be an object`);
	const extra = Object.keys(raw).find((key) => !REVIEWER_KEYS.has(key));
	if (extra !== undefined) {
		throw new ConfigError(`${named}: a reviewer has no \`${extra}\` (a numeric \`id\`, not a login)`);
	}
	const { type, id } = raw;
	if (type !== "User" && type !== "Team") {
		throw new ConfigError(`${named}: a reviewer's \`type\` is "User" or "Team"`);
	}
	if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
		throw new ConfigError(`${named}: a reviewer's \`id\` is GitHub's numeric id, a positive whole number`);
	}
	const key = `${type}:${id}`;
	if (seen.has(key)) throw new ConfigError(`${named}: reviewer ${key} is listed twice`);
	seen.add(key);
}

/** Checks one entry of `repo.environments`, which is at position `index` and whose name is not yet in `seen`. */
function validateEntry(raw: unknown, index: number, seen: Set<string>): void {
	const at = `\`repo.environments[${index}]\``;
	if (!isObject(raw)) throw new ConfigError(`${at} must be an object`);
	const unknown = Object.keys(raw).find((key) => !KEYS.has(key));
	if (unknown !== undefined) {
		throw new ConfigError(`${at} has no \`${unknown}\` (use ${[...KEYS].map((k) => `\`${k}\``).join(", ")})`);
	}
	const { name, waitTimer, preventSelfReview, reviewers } = raw;
	if (typeof name !== "string" || name.trim() === "") throw new ConfigError(`${at} needs a \`name\``);
	const lower = name.toLowerCase();
	if (seen.has(lower)) throw new ConfigError(`${at}: ${JSON.stringify(name)} is declared twice (names ignore case)`);
	seen.add(lower);
	const named = `\`repo.environments[${name}]\``;
	if (waitTimer !== undefined) {
		if (
			typeof waitTimer !== "number" ||
			!Number.isInteger(waitTimer) ||
			waitTimer < 0 ||
			waitTimer > MAX_WAIT_TIMER
		) {
			throw new ConfigError(`${named}: \`waitTimer\` is a whole number of minutes from 0 to ${MAX_WAIT_TIMER}`);
		}
	}
	if (preventSelfReview !== undefined && typeof preventSelfReview !== "boolean") {
		throw new ConfigError(`${named}: \`preventSelfReview\` is true or false`);
	}
	if (reviewers === undefined) return;
	if (!Array.isArray(reviewers)) throw new ConfigError(`${named}: \`reviewers\` must be a list`);
	const list = reviewers as unknown[];
	if (list.length > MAX_REVIEWERS) {
		throw new ConfigError(`${named}: GitHub allows at most ${MAX_REVIEWERS} reviewers, got ${list.length}`);
	}
	const seenReviewers = new Set<string>();
	for (const reviewer of list) validateReviewer(reviewer, named, seenReviewers);
}

/**
 * Check `repo.environments` (#2674): each entry names an Environment once (names ignore case) and uses only the keys of
 * `RepoEnvironment`; a reviewer is a `User` or a `Team` with a positive whole `id` (a login would be ignored by GitHub),
 * at most six and none twice; `waitTimer` is a whole number of minutes from 0 to 43200; `preventSelfReview` is a boolean.
 *
 * @param environments - `repo.environments`, if the config has it.
 * @throws {ConfigError} Naming the path of the first problem found.
 */
export function validateRepoEnvironments(environments: readonly RepoEnvironment[] | undefined): void {
	if (environments === undefined) return;
	const list: unknown = environments;
	if (!Array.isArray(list)) throw new ConfigError("`repo.environments` must be a list");
	const seen = new Set<string>();
	(list as unknown[]).forEach((entry, index) => validateEntry(entry, index, seen));
}
