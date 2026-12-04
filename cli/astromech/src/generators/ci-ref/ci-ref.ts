/**
 * Where the reusable workflows and composite actions that every generated workflow calls are hosted, and at which ref.
 * The templates and the reusables' sources spell every reference as {@link CI_TARGET} does, so a reference is
 * what the file says. {@link CI_HOME} is where the code that writes a reference itself (`reusableWorkflowRef`) and
 * `localize` look; moving the home means changing it and the references in the sources (spec
 * `tech-workflows-in-holocron`, issue #1474, #2904).
 */

/** The base path of a hosted workflow or action, without its name: `<owner>/<repo>/<dir>`, and the ref to run it at. */
export interface CiHome {
	/** Base of the reusable workflows; a name and `.yml` follow. */
	workflows: string;
	/** Base of the composite actions; a name follows. */
	actions: string;
	/** The git ref every reference is pinned to. */
	ref: string;
}

/**
 * The org slug a CLI user gets when no config names one. Where a resolved config is in reach, `config.org` is the
 * source and this is only the fallback; a command with no config (`new repo`, `sync github`, `publish --sync-trust`)
 * uses it as it is.
 */
export const DEFAULT_ORG = "theholocron";

/** The `owner/repo` of the org's `.github` repo, which holds the frozen reusable workflows (and Sentinel's dispatch target). */
export const DOT_GITHUB_REPO = `${DEFAULT_ORG}/.github`;

/** The `owner/repo` of this monorepo, where the CLI, the reusables' sources and the Trusted Publisher config live. */
export const HOLOCRON_REPO = `${DEFAULT_ORG}/holocron`;

/**
 * Where the hosted files live and the tag generated callers pin them to: `theholocron/holocron` at `ci-v1`, the tag the
 * first release of the `ci` group makes on the promoted `main`. Only flat names, and `ci.yml`, exist there. The repo
 * that serves the files calls them by path instead ({@link localize}).
 */
export const CI_TARGET: CiHome = {
	workflows: `${HOLOCRON_REPO}/.github/workflows`,
	actions: `${HOLOCRON_REPO}/ci/actions`,
	ref: "ci-v1",
};

/**
 * Where generated workflows call the hosted files: {@link CI_TARGET}. It was the frozen copies in `theholocron/.github`
 * at `main` until the tag existed (spec `ci-flat-task-vocabulary`, phase K).
 */
export const CI_HOME: CiHome = { ...CI_TARGET };

/**
 * A `uses:` value for a hosted reusable workflow, for generated YAML that is not written in a template. `file` is the
 * flat name (`deploy.yml`).
 */
export function reusableWorkflowRef(file: string, home: CiHome = CI_HOME): string {
	return `${home.workflows}/${file}@${home.ref}`;
}

/**
 * `text` with every reference to a hosted reusable workflow at `home` rewritten to the file in the same checkout
 * (`./.github/workflows/<name>.yml`). For the repo that serves the reusables: its own callers then run the reusable at
 * their own commit, so a PR that edits one exercises it. Composite actions are left on their full ref, because a
 * reusable called from another repository cannot see this checkout.
 */
export function localize(text: string, home: CiHome = CI_HOME): string {
	const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const reference = new RegExp(`${escaped(home.workflows)}/([\\w.-]+)@${escaped(home.ref)}`, "g");
	return text.replace(reference, (_all, name: string) => `./.github/workflows/${name}`);
}
