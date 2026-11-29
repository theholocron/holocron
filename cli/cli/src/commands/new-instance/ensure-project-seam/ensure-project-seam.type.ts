import type { ensureInstanceProject } from "../../setup/ensure-instance-project/index.js";
import type { loadAppSeam } from "../load-app-seam/load-app-seam.js";

/** The collaborators of {@link ensureProjectSeam}; each defaults to the real one. */
export interface EnsureProjectSeamDeps {
	loadApp: typeof loadAppSeam;
	ensureInstanceProject: typeof ensureInstanceProject;
}
