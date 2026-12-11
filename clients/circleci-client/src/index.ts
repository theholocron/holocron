import { me } from "./me/me.js";
import { pipelines } from "./pipelines/pipelines.js";
import { projects } from "./projects/projects.js";
import { type CircleciClientOptions, createCircleciRestClient } from "./utils.js";
import { workflows } from "./workflows/workflows.js";

export type { CircleciUser } from "./me/me.js";
export type {
	CircleciParameterValue,
	CircleciPipeline,
	CircleciWorkflow,
	PipelineRef,
	RunPipelineInput,
	RunPipelineResult,
	TriggeredPipeline,
	TriggerPipelineInput,
} from "./pipelines/pipelines.js";
export type {
	CircleciEnvVar,
	CircleciPipelineDefinition,
	CircleciProject,
	CircleciProjectSettings,
} from "./projects/projects.js";
export type { CircleciClientOptions } from "./utils.js";
export type { CircleciJob, RerunWorkflowInput } from "./workflows/workflows.js";

/** Creates a CircleCI API v2 client with `me`, `pipelines`, `projects` and `workflows` groups, all sharing one REST client. */
export function createCircleciClient(opts: CircleciClientOptions) {
	const rest = createCircleciRestClient(opts);
	return {
		me: me(rest),
		pipelines: pipelines(rest),
		projects: projects(rest),
		workflows: workflows(rest),
	};
}

/** The client `createCircleciClient` returns. */
export type CircleciClient = ReturnType<typeof createCircleciClient>;
