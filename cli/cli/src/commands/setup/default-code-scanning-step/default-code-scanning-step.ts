import type { Source } from "../../../plugin/index.js";
import { runStep, type SetupStepResult } from "../run-step/index.js";

/**
 * The CodeQL step of `setup`. GitHub accepts CodeQL results from one configuration only, so a repo whose `scan:code`
 * task runs CodeQL itself (`advanced`) must have the default setup off, and any other repo gets it on.
 *
 * Turning it off is idempotent: a default setup that already reads off is left alone. GitHub switches the default
 * setup on by itself when a repository is made public, so after the change the state is read again and a setup that
 * still reads on is a failure, not a quiet success (holocron#3092). A refusal for plan or permission is a skipped or
 * failed row from {@link runStep}, as before.
 */
export async function defaultCodeScanningStep(
	source: Source,
	advanced: boolean,
	dryRun: boolean
): Promise<SetupStepResult> {
	if (!advanced) {
		return runStep("source", "enableCodeScanning", dryRun, async () => source.enableCodeScanning());
	}
	return runStep("source", "disableDefaultCodeScanning", dryRun, async () => {
		const before = await source.getSecurity?.().catch(() => undefined);
		if (before?.codeScanningDefaultSetup === false) return "already off";
		await source.disableDefaultCodeScanning();
		const after = await source.getSecurity?.().catch(() => undefined);
		if (after?.codeScanningDefaultSetup === true) {
			throw new Error(
				"GitHub accepted the change but CodeQL default setup still reads on, so the `scan:code` check will fail; turn it off in the repository's Code security settings"
			);
		}
		return "default setup off";
	});
}
