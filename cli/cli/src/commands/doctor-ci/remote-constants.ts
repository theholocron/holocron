import { DOT_GITHUB_REPO, HOLOCRON_REPO } from "@theholocron/astromech";

/** The tag generated callers pin the hosted files to (`CI_TARGET.ref` in astromech). */
export const CI_TAG = "ci-v1";

/** The line a frozen copy carries in `theholocron/.github` (written by `holocron sync github` until it stopped). */
export const FROZEN_NOTICE = "DEPRECATED — frozen copy";

export const API = "https://api.github.com";
export const RAW = "https://raw.githubusercontent.com";
export { DOT_GITHUB_REPO, HOLOCRON_REPO };

/** The first-line marker of a workflow nobody generates (`# HAND-MAINTAINED`), live rather than a frozen copy. */
export const HAND_MAINTAINED = "# HAND-MAINTAINED";
