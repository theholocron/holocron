import type { TokenExpectation } from "@theholocron/cli";

/**
 * Where the CircleCI personal API token (`HOLOCRON_CIRCLECI_TOKEN`) is held: `dev`, the maintainer's own machine,
 * for `holocron cutover ci`, `holocron update ci`, `holocron setup` and `holocron doctor ci`, and `ci`, whose copy the manually run `switch-circleci` workflow
 * reads. CircleCI reports neither a
 * token's scope nor its expiry (a personal token acts as its user, with that user's access to the project), so no
 * permissions are declared and nothing claims more than `GET /me` proves. Change this and the CircleCI row of
 * `docs/src/content/docs/tokens.mdx` together.
 */
export const EXPECTED: TokenExpectation = { layers: ["dev", "ci"] };
