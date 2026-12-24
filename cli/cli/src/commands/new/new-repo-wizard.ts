import { input, select } from "@inquirer/prompts";

import { parseTopics, validateRepoName } from "./index.js";
import type { NewRepoArgs } from "./new-repo.args.js";

/** The prompts the wizard asks with: `@inquirer/prompts`, or stand-ins in a test. */
export interface WizardPrompts {
	input: typeof input;
	select: typeof select;
}

export interface NewRepoAnswers {
	type: string | undefined;
	name: string | undefined;
	description: string | undefined;
	homepage: string | undefined;
	vaultProvider: string | undefined;
	vaultProject: string | undefined;
	vaultConfig: string | undefined;
	deploymentProvider: string | undefined;
	agent: string | undefined;
	runtimeEnvironment: string | undefined;
	topics: string[];
	protection: string | undefined;
	openSource: boolean | undefined;
	usesExternalPackages: boolean | undefined;
	skills: string[];
	isTemplate: boolean | undefined;
}

/** `holocron new repo`'s interactive wizard: asks for every field not already supplied as an argument. */
export async function askNewRepoAnswers(
	argv: Pick<
		NewRepoArgs,
		| "type"
		| "name"
		| "description"
		| "homepage"
		| "vault"
		| "deployment"
		| "agent"
		| "runtime-environment"
		| "topics"
		| "protection"
		| "open-source"
		| "uses-external-packages"
		| "skills"
		| "is-template"
	>,
	prompts: WizardPrompts = { input, select }
): Promise<NewRepoAnswers> {
	const { input: ask, select: choose } = prompts;
	let type = argv.type;
	let name = argv.name;
	let description = argv.description;
	let homepage = argv.homepage;
	let vaultProvider = argv.vault;
	let vaultProject: string | undefined;
	let vaultConfig: string | undefined;
	let deploymentProvider = argv.deployment;
	let agent = argv.agent;
	let runtimeEnvironment = argv["runtime-environment"];
	let topics: string[] = parseTopics(argv.topics);
	let protection = argv.protection;
	let openSource = argv["open-source"];
	let usesExternalPackages = argv["uses-external-packages"];
	let skills: string[] = parseTopics(argv.skills);
	const isTemplate = argv["is-template"];

	// Interactive wizard — skip any field already supplied as a CLI arg
	if (!type) {
		type = await choose({
			message: "Template type:",
			choices: [
				{ name: "node    — Node.js library or tool", value: "node" },
				{
					name: "cli     — CLI application (inquirer, chalk, yargs)",
					value: "cli",
				},
				{
					name: "cli-adapter — CLI application built on the adapter pattern (domain interface, adapter, fake)",
					value: "cli-adapter",
				},
				{ name: "monorepo — Turbo monorepo", value: "monorepo" },
				{ name: "monorepo-react — Turbo monorepo of React libraries", value: "monorepo-react" },
				{ name: "monorepo-nextjs — Turbo monorepo with a Next.js app", value: "monorepo-nextjs" },
				{ name: "react   — React component library", value: "react" },
				{ name: "nextjs  — Next.js application", value: "nextjs" },
				{ name: "base    — Minimal repo (no package.json)", value: "base" },
			],
		});
	}

	if (!name) {
		name = await ask({
			message: "Repo name (kebab-case):",
			validate: validateRepoName,
		});
		name = name.trim();
	}

	if (description === undefined) {
		description = await ask({ message: "Short description:" });
	}

	if (homepage === undefined) {
		const raw = await ask({ message: "Homepage URL (optional, Enter to skip):" });
		homepage = raw.trim() || undefined;
	}

	if (!runtimeEnvironment) {
		runtimeEnvironment = await choose({
			message: "Runtime environment:",
			choices: [
				{ name: "node      — Node.js process", value: "node" },
				{ name: "browser   — Browser only", value: "browser" },
				{ name: "universal — Node.js + browser", value: "universal" },
				{ name: "none      — No runtime (docs, config, etc.)", value: "none" },
			],
			default: type === "base" ? "none" : "node",
		});
	}

	if (!vaultProvider) {
		vaultProvider = await choose({
			message: "Vault provider:",
			choices: [
				{ name: "None", value: "none" },
				{ name: "Doppler", value: "doppler" },
				{ name: "1Password", value: "1password" },
				{ name: "Infisical", value: "infisical" },
			],
		});
	}

	if (vaultProvider === "doppler") {
		vaultProject = await ask({ message: "Doppler project name:", default: name });
		vaultConfig = await ask({ message: "Doppler config:", default: "dev" });
	} else if (vaultProvider === "1password" || vaultProvider === "infisical") {
		vaultProject = await ask({
			message: `${vaultProvider === "1password" ? "1Password vault" : "Infisical project"} name:`,
			default: name,
		});
	}

	if (!deploymentProvider) {
		deploymentProvider = await choose({
			message: "Deployment provider:",
			choices: [
				{ name: "None", value: "none" },
				{ name: "Vercel", value: "vercel" },
			],
		});
	}

	if (!agent) {
		agent = await choose({
			message: "AI agent:",
			choices: [
				{ name: "Claude", value: "claude" },
				{ name: "None", value: "none" },
			],
		});
	}

	if (topics.length === 0) {
		const raw = await ask({ message: "Topics (comma-separated, optional):" });
		topics = parseTopics(raw);
	}

	if (!protection) {
		protection = await choose({
			message: "Branch protection:",
			choices: [
				{ name: "strict    — required reviews + passing checks", value: "strict" },
				{
					name: "balanced  — required reviews, flexible checks",
					value: "balanced",
				},
				{ name: "none      — no branch ruleset", value: "none" },
			],
		});
	}

	if (openSource === undefined) {
		const ans = await choose({
			message: "Open source (a public repository)?",
			choices: [
				{ name: "No (private)", value: "no" },
				{ name: "Yes (public)", value: "yes" },
			],
			default: "no",
		});
		openSource = ans === "yes";
	}

	if (usesExternalPackages === undefined) {
		const ans = await choose({
			message: "Uses external APIs or services?",
			choices: [
				{ name: "Yes", value: "yes" },
				{ name: "No", value: "no" },
			],
		});
		usesExternalPackages = ans === "yes";
	}

	if (skills.length === 0) {
		const raw = await ask({ message: "Agent skills (comma-separated, optional):" });
		skills = parseTopics(raw);
	}

	return {
		type,
		name,
		description,
		homepage,
		vaultProvider,
		vaultProject,
		vaultConfig,
		deploymentProvider,
		agent,
		runtimeEnvironment,
		topics,
		protection,
		openSource,
		usesExternalPackages,
		skills,
		isTemplate,
	};
}
