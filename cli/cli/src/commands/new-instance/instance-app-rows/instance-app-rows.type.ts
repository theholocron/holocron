import type { RunDoctorGitHubAppInput } from "../../doctor-github-app/index.js";

/** What {@link instanceAppRows} needs: `doctor github-app`'s own input and the name of the one instance to check. */
export interface InstanceAppRowsInput extends Pick<
	RunDoctorGitHubAppInput,
	"loaded" | "context" | "loader" | "readManifest" | "api" | "now"
> {
	/** The `githubApps` entry's `name`: the instance's App. */
	instanceName: string;
}
