import type { RunDoctorSecretsInput } from "../../doctor-secrets/index.js";

/** What {@link instanceSecretsRow} needs: `doctor secrets`' own input and the instance's vault Environment. */
export interface InstanceSecretsRowInput extends Pick<RunDoctorSecretsInput, "loaded" | "context" | "loader"> {
	/** The instance's vault Environment, as `repo.secrets.deploy` resolves it (`<org/repo> - preview`). */
	environment: string;
}
