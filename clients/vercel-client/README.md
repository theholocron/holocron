# `@theholocron/vercel-client`

TypeScript client for the [Vercel API](https://vercel.com/docs/rest-api).

## Install

```bash
pnpm add @theholocron/vercel-client
```

## Usage

```ts
import { createVercelClient } from "@theholocron/vercel-client";

const vercel = createVercelClient({
  token: process.env.VERCEL_TOKEN!,
  teamId: process.env.VERCEL_TEAM_ID, // optional; appended to every request
});

// Get the authenticated user
const { user } = await vercel.user.get();

// List projects
const { projects } = await vercel.projects.list();

// The charges billed in a period, one record per service, project and day (read-only)
const charges = await vercel.billing.charges({ from: "2026-11-01T00:00:00Z", to: "2026-12-01T00:00:00Z" });

// Get a project by name or id
const project = await vercel.projects.get("my-app");

// Create a project
const created = await vercel.projects.create({
  name: "my-app",
  framework: "nextjs",
  repo: "org/repo",
});

// Update project settings
await vercel.projects.update("project-id", {
  previewDeploymentsDisabled: true,
});

// List env vars
const { envs } = await vercel.env.list("project-id");

// Set (upsert) an env var
await vercel.env.set("project-id", "production", "API_URL", "https://api.example.com");

// Trigger a deployment (requires a project linked to a Git repo)
const deployment = await vercel.deployments.trigger({
  projectName: "my-app",
  branch: "main",
  repoId: project.link?.repoId!,
  target: "production",
});

// Create a deployment directly from source files — no linked repo required
const fnDeployment = await vercel.deployments.create({
  projectName: "my-fn",
  files: [{ file: "api/webhook.js", content: "export default () => new Response('ok');" }],
  framework: null, // no framework preset — a bare function, not an app
  target: "production",
});

// Trigger a deployment that skips Vercel's build cache (sends VERCEL_FORCE_NO_BUILD_CACHE=1 as a build variable)
await vercel.deployments.trigger({
  projectName: "my-app",
  branch: "main",
  repoId: project.link?.repoId!,
  noBuildCache: true,
});

// Poll deployment status; `checks` has each deployment check's state and `inspectorUrl` the deployment's page
const status = await vercel.deployments.get(deployment.id);

// Which deployment does a hostname serve right now? (A 404 means no such alias.)
const alias = await vercel.aliases.get("example.com");
console.log(alias.deploymentId);

// List a project's custom domains
const { domains } = await vercel.domains.list("project-id");

// Add a custom domain — the CNAME target is generated per-project by
// Vercel, not a fixed well-known host; always read it from the response
const added = await vercel.domains.add("project-id", "sentinel.example.com");
if (!added.verified) {
  console.log(added.verification); // [{ type: "CNAME", domain, value }]
}

// Assign a domain to a git branch: it then serves that branch's latest preview
// deployment. A domain added WITHOUT gitBranch serves production.
await vercel.domains.add("project-id", "preview-api.example.com", { gitBranch: "main" });
// Move an attached domain to another branch (gitBranch: null serves production again)
await vercel.domains.update("project-id", "preview-api.example.com", { gitBranch: "release" });
```

## Status

`v0.11.3` — published on npm. APIs may shift before v1.
