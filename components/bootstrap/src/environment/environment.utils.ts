import type { TEnvironment } from "./environment";

const ENVIRONMENTS: readonly string[] = ["development", "test", "staging", "production"];

/** Reads one environment variable. */
type ReadVariable = () => string | undefined;

// Each variable is read by its full name (`process.env.X`) so a bundler can inline it. Guarding with
// `typeof process` would hide an inlined value in a browser that has no `process` (a Vite build, a static
// Storybook), so each read is tried and a missing `process` only drops that candidate.
function read(variable: ReadVariable): string | undefined {
	try {
		return variable();
	} catch {
		return undefined;
	}
}

/**
 * The environment the application runs in: the first valid value of `NEXT_PUBLIC_ENVIRONMENT`, `NODE_ENV` and
 * `ENVIRONMENT`, or `production` when none is.
 *
 * @returns The environment.
 */
export function resolveEnvironment(): TEnvironment {
	const candidates = [
		read(() => process.env.NEXT_PUBLIC_ENVIRONMENT),
		read(() => process.env.NODE_ENV),
		read(() => process.env.ENVIRONMENT),
	];

	return (candidates.find((candidate) => candidate && ENVIRONMENTS.includes(candidate)) ??
		"production") as TEnvironment;
}
