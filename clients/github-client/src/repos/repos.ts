import { ProviderApiError } from "@theholocron/http-client";

import type { RestClient } from "../utils.js";
import { repoBase } from "../utils.js";

/** A repository as GitHub returns it, with only the fields this client reads. */
export interface GitHubRepo {
	/** The repository's numeric id, which organization secrets and variables name their readers by. */
	id: number;
	/** The name of the repository's default branch. */
	default_branch: string;
	/** The repository's `owner/name`. */
	full_name: string;
	/** Whether the repository is archived (read-only). */
	archived?: boolean;
	/** The repository description. */
	description?: string | null;
	/** The repository homepage URL. */
	homepage?: string | null;
	/** The topics set on the repository. */
	topics?: string[];
	/** Whether squash merging is allowed. */
	allow_squash_merge?: boolean;
	/** Whether merge commits are allowed. */
	allow_merge_commit?: boolean;
	/** Whether rebase merging is allowed. */
	allow_rebase_merge?: boolean;
	/** What a squash commit's subject is made from (`PR_TITLE`, `COMMIT_OR_PR_TITLE`, ...). */
	squash_merge_commit_title?: string;
	/** What a squash commit's body is made from (`PR_BODY`, `COMMIT_MESSAGES`, `BLANK`). */
	squash_merge_commit_message?: string;
	/** Whether auto-merge is allowed. */
	allow_auto_merge?: boolean;
	/** Whether a pull request branch can be updated from its base. */
	allow_update_branch?: boolean;
	/** Whether a merged pull request's branch is deleted. */
	delete_branch_on_merge?: boolean;
	/** Whether issues are enabled. */
	has_issues?: boolean;
	/** Whether discussions are enabled. */
	has_discussions?: boolean;
	/** Whether projects are enabled. */
	has_projects?: boolean;
	/** Whether the wiki is enabled. */
	has_wiki?: boolean;
	/** Each feature's `status` (`enabled` / `disabled`). Only an admin token sees it; absent for the rest. */
	security_and_analysis?: Record<string, { status: string } | undefined> | null;
}

/** A file's contents as the contents API returns them. */
export interface GitHubContents {
	/** The file content, encoded as named by `encoding`. */
	content: string;
	/** The encoding of `content`, normally `base64`. */
	encoding: string;
}

/** A repository just made from a template: the repository, with the URL `git clone` takes. */
export interface GitHubGeneratedRepo extends GitHubRepo {
	/** The HTTPS URL `git clone` takes. */
	clone_url: string;
}

/** How {@link repos}`.generateFromTemplate` waits for GitHub to copy the template into the new repository. */
export interface WaitForTemplateOptions {
	/** How many times to look for the first commit. Default 30. */
	attempts?: number;
	/** Milliseconds between two looks. Default 2000. */
	delayMs?: number;
	/** Replaces the wait itself, for tests. */
	sleep?: (ms: number) => Promise<void>;
}

/**
 * Waits until a repository has its first commit. `POST /repos/{template}/generate` answers as soon as the repository
 * exists and GitHub copies the template's files afterwards; until then `GET /commits` answers 409 ("Git Repository is
 * empty"), or 404 for a moment. Any other failure is returned as it came.
 */
async function waitForFirstCommit(rest: RestClient, fullName: string, wait: WaitForTemplateOptions): Promise<void> {
	const attempts = wait.attempts ?? 30;
	const delayMs = wait.delayMs ?? 2000;
	const sleep = wait.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			await rest.request(`${repoBase(fullName)}/commits?per_page=1`);
			return;
		} catch (err) {
			const status = (err as ProviderApiError).status;
			if (status !== 409 && status !== 404) throw err;
		}
		if (attempt < attempts) await sleep(delayMs);
	}
	throw new ProviderApiError(
		`${fullName} was created, but GitHub had not copied the template into it after ${attempts} tries; it exists, so delete it, or clone it once it has filled in`,
		408,
		""
	);
}

/** The body of {@link repos}`.generateFromTemplate`. */
export interface GenerateRepoInput {
	/** The account that owns the new repository (an organization the token reaches, or the token's user). */
	owner: string;
	/** The new repository's name. */
	name: string;
	/** The new repository's description. */
	description?: string;
	/** Make it private. Default `true`. */
	private?: boolean;
}

/**
 * The error a failed generate becomes, so the person reads what to change. GitHub answers a name that is taken with a
 * 422 whose body (a raw string) says `name already exists`; a token without the permission with a 403; a template the
 * token cannot see, or an owner it does not reach, with a 404. Anything else is returned as it came.
 */
function explainGenerateError(error: unknown, template: string, input: GenerateRepoInput): ProviderApiError {
	// The REST client wraps every failure, a transport one included, in a ProviderApiError.
	const err = error as ProviderApiError;
	const target = `${input.owner}/${input.name}`;
	if (err.status === 422 && String(err.details).includes("already exists")) {
		return new ProviderApiError(`${target} already exists; it was not touched`, 422, err.details);
	}
	if (err.status === 403) {
		return new ProviderApiError(
			`the token cannot create ${target} from ${template} (403): it needs Administration: write on the repositories of ${input.owner} and Contents: read on ${template}`,
			403,
			err.details
		);
	}
	if (err.status === 404) {
		return new ProviderApiError(
			`${template} was not found, or the token cannot see it or create in ${input.owner} (404)`,
			404,
			err.details
		);
	}
	return err;
}

export function repos(rest: RestClient) {
	return {
		getRepo: (repo: string): Promise<GitHubRepo> => rest.request<GitHubRepo>(repoBase(repo)),

		updateRepo: (repo: string, settings: Record<string, unknown>): Promise<void> =>
			rest.request<void>(repoBase(repo), {
				method: "PATCH",
				body: settings,
			}),

		getContents: (repo: string, path: string): Promise<GitHubContents> =>
			rest.request<GitHubContents>(`${repoBase(repo)}/contents/${path}`),

		/**
		 * Makes a repository from a template repository (`POST /repos/{template}/generate`). It never overwrites: a name
		 * that is taken fails with a 422 that says so. Needs Administration: write on the new owner's repositories and
		 * Contents: read on the template. It returns once the new repository has its first commit (GitHub copies the
		 * template's files after it makes the repository, #3064), or fails naming the repository that now exists.
		 */
		generateFromTemplate: async (
			template: string,
			input: GenerateRepoInput,
			wait: WaitForTemplateOptions = {}
		): Promise<GitHubGeneratedRepo> => {
			let made: GitHubGeneratedRepo;
			try {
				made = await rest.request<GitHubGeneratedRepo>(`${repoBase(template)}/generate`, {
					method: "POST",
					body: {
						owner: input.owner,
						name: input.name,
						private: input.private ?? true,
						...(input.description === undefined ? {} : { description: input.description }),
					},
				});
			} catch (err) {
				throw explainGenerateError(err, template, input);
			}
			await waitForFirstCommit(rest, made.full_name, wait);
			return made;
		},
	};
}
