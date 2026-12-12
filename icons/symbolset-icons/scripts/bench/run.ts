// Measures the two ways to draw an icon, on the generated sets: bundle size (a sprite inlined once, an external sprite, one
// component per icon) and render cost in Chromium. Needs `pnpm generate` first, since it measures the real sets.
//
//   pnpm bench [--set standard] [--runs 15]
//
// It builds each scenario with Vite into `.bench/` (git-ignored), serves it over HTTP and drives it with Playwright.
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { brotliCompressSync, gzipSync } from "node:zlib";

import react from "@vitejs/plugin-react";
import { chromium } from "playwright";
import { build } from "vite";

import { median, table } from "./stats.ts";

const { values } = parseArgs({ options: { runs: { type: "string" }, set: { type: "string" } } });

const RUNS = Number(values.runs ?? 15);
const ROOT = resolve(import.meta.dirname, "..", "..");
const BENCH = join(ROOT, ".bench");
const SRC = join(ROOT, "src");
const GENERATED = join(SRC, "generated");
/** The sets in `src/generated`: the ones `pnpm generate` wrote or the ones committed. */
const ALL_SETS = existsSync(GENERATED)
	? readdirSync(GENERATED, { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => entry.name)
			.sort()
	: [];
const SET = values.set ?? (ALL_SETS.includes("standard") ? "standard" : ALL_SETS[0]) ?? "standard";

/** Bundle-size scenarios: each is the source of a small application, built with React left external. */
const SIZE_SCENARIOS: Record<string, string> = {
	"inline sprite, 3 icons": `
import { Icon, SpriteSheet } from "${SRC}/icon";
import { sprite } from "${SRC}/generated/${SET}";
export const App = () => (<><SpriteSheet sprite={sprite} /><Icon set="${SET}" name={"a" as never} /><Icon set="${SET}" name={"b" as never} /><Icon set="${SET}" name={"c" as never} /></>);`,
	"external sprite, 3 icons": `
import { Icon } from "${SRC}/icon";
export const App = () => (<><Icon set="${SET}" name={"a" as never} spriteUrl="/s.svg" /><Icon set="${SET}" name={"b" as never} spriteUrl="/s.svg" /><Icon set="${SET}" name={"c" as never} spriteUrl="/s.svg" /></>);`,
};

/** Render scenarios: the same list of icons drawn each way. */
const RENDER_MODES = ["inline sprite", "external sprite", "per-icon component"] as const;

function renderSource(): string {
	return `
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Icon, SpriteSheet } from "${SRC}/icon";
import * as set from "${SRC}/generated/${SET}";

const names = set.names as readonly string[];
const components = Object.entries(set).filter(([key]) => /^[A-Z]/.test(key)).map(([, value]) => value as (props: { color?: string }) => unknown);
const nextFrame = () => new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now()))));

export async function run(mode: string, count: number) {
	const host = document.createElement("div");
	document.body.append(host);
	const root = createRoot(host);
	const tree = (color: string) => {
		const items = Array.from({ length: count }, (_, index) => index);
		if (mode === "per-icon component") {
			return <div style={{ color }}>{items.map((i) => { const C = components[i % components.length] as never as (p: { size: number }) => JSX.Element; return <C key={i} size={24} />; })}</div>;
		}
		const url = mode === "external sprite" ? "/sprite.svg" : undefined;
		return (
			<div style={{ color }}>
				{mode === "inline sprite" ? <SpriteSheet sprite={set.sprite} /> : null}
				{items.map((i) => <Icon key={i} name={names[i % names.length] as never} set={"${SET}" as never} size={24} spriteUrl={url} />)}
			</div>
		);
	};
	const t0 = performance.now();
	flushSync(() => root.render(tree("red")));
	document.body.offsetHeight;
	const tCommit = performance.now();
	const tPaint = await nextFrame();
	const t1 = performance.now();
	flushSync(() => root.render(tree("blue")));
	document.body.offsetHeight;
	const tRerender = performance.now();
	await nextFrame();
	const html = host.innerHTML.length;
	const nodes = host.querySelectorAll("*").length;
	root.unmount();
	host.remove();
	return { commit: tCommit - t0, firstPaint: tPaint - t0, rerender: tRerender - t1, html, nodes };
}`;
}

function kb(bytes: number): string {
	return (bytes / 1024).toFixed(1);
}

async function bundleSize(
	name: string,
	source: string,
	external: boolean
): Promise<{ raw: number; gzip: number; brotli: number }> {
	const file = join(BENCH, `size-${name.replaceAll(/\W+/g, "-")}.tsx`);

	await writeFile(file, source);
	const result = await build({
		build: {
			lib: { entry: file, fileName: "out", formats: ["es"] },
			minify: true,
			rollupOptions: external ? { external: [/^react/] } : {},
			write: false,
		},
		configFile: false,
		logLevel: "silent",
		plugins: [react()],
		root: ROOT,
	});
	const outputs = (Array.isArray(result) ? result : [result]).flatMap((entry) =>
		"output" in entry ? entry.output : []
	);
	const code = outputs.map((chunk) => ("code" in chunk ? chunk.code : "")).join("");
	const buffer = Buffer.from(code);

	return { brotli: brotliCompressSync(buffer).length, gzip: gzipSync(buffer).length, raw: buffer.length };
}

async function main(): Promise<void> {
	if (ALL_SETS.length === 0) {
		console.log("No sets in src/generated: run `pnpm generate` first.");

		return;
	}

	await rm(BENCH, { force: true, recursive: true });
	await mkdir(BENCH, { recursive: true });
	const exported = (set: string) =>
		readFile(join(SRC, "generated", set, "icons.ts"), "utf8").then((text) =>
			[...text.matchAll(/^export const (\w+) =/gm)].map((match) => match[1])
		);
	const sizeRows: string[][] = [];
	const row = async (name: string, source: string) => {
		const size = await bundleSize(name, source, true);

		sizeRows.push([name, kb(size.raw), kb(size.gzip), kb(size.brotli)]);
	};
	const icons = await exported(SET);
	const perIcon = (count: number) => {
		const used = icons.slice(0, count);

		return `import { ${used.join(", ")} } from "${SRC}/generated/${SET}";\nexport const App = () => [${used.map((name) => `<${name} />`).join(",")}];`;
	};

	for (const [name, source] of Object.entries(SIZE_SCENARIOS)) {
		await row(name, source);
	}

	for (const count of [3, 10, 30, 60, icons.length]) {
		await row(`per-icon components, ${count === icons.length ? `all ${count}` : count} icons`, perIcon(count));
	}

	const allSprites = `${ALL_SETS.map((set, index) => `import { sprite as s${index} } from "${SRC}/generated/${set}";`).join("\n")}\nexport const all = [${ALL_SETS.map((_, index) => `s${index}`).join(",")}];`;
	const allIcons = (
		await Promise.all(
			ALL_SETS.map(async (set, index) => {
				const used = await exported(set);

				return `import * as s${index} from "${SRC}/generated/${set}";\nexport const c${index} = [${used.map((name) => `s${index}.${name}`).join(",")}];`;
			})
		)
	).join("\n");

	await row(
		`${SET}: the sprite string alone (every icon, inline)`,
		`import { sprite } from "${SRC}/generated/${SET}";\nexport const all = sprite;`
	);
	await row(`all ${ALL_SETS.length} sets: every sprite`, allSprites);
	await row(`all ${ALL_SETS.length} sets: every icon as a component`, allIcons);

	const spriteFile = await readFile(join(SRC, "generated", SET, `${SET}.svg`));

	sizeRows.push([
		`external ${SET}.svg (a cached file, not in the bundle)`,
		kb(spriteFile.length),
		kb(gzipSync(spriteFile).length),
		kb(brotliCompressSync(spriteFile).length),
	]);

	// Render: build once, serve, drive.
	const entry = join(BENCH, "render.tsx");

	await writeFile(entry, renderSource());
	await build({
		build: {
			emptyOutDir: true,
			lib: { entry, fileName: "render", formats: ["es"] },
			minify: true,
			outDir: join(BENCH, "dist"),
		},
		configFile: false,
		define: { "process.env.NODE_ENV": '"production"' },
		logLevel: "silent",
		plugins: [react()],
		root: ROOT,
	});
	const bundle = await readFile(join(BENCH, "dist", "render.js"), "utf8");
	const spriteText = spriteFile.toString("utf8");
	const server = createServer((request, response) => {
		if (request.url === "/render.js") {
			response.setHeader("content-type", "text/javascript");
			response.end(bundle);
		} else if (request.url === "/sprite.svg") {
			response.setHeader("content-type", "image/svg+xml");
			response.setHeader("cache-control", "max-age=3600");
			response.end(spriteText);
		} else {
			response.setHeader("content-type", "text/html");
			response.end("<!doctype html><meta charset=utf-8><body></body>");
		}
	}).listen(0);
	const port = (server.address() as { port: number }).port;
	const browser = await chromium.launch();
	const renderRows: string[][] = [];

	for (const count of [100, 1000, 3000]) {
		for (const mode of RENDER_MODES) {
			const samples: { commit: number; firstPaint: number; rerender: number; html: number; nodes: number }[] = [];

			for (let run = 0; run < RUNS; run += 1) {
				const page = await browser.newPage();

				await page.goto(`http://localhost:${port}/`);
				const sample = await page.evaluate(
					async ([m, n]) => {
						const url = "/render.js";
						const module = (await import(/* @vite-ignore */ url)) as {
							run: (mode: string, count: number) => Promise<never>;
						};

						return module.run(m, n);
					},
					[mode, count] as const
				);

				samples.push(sample);
				await page.close();
			}

			const pick = (key: "commit" | "firstPaint" | "rerender") =>
				median(samples.map((sample) => sample[key])).toFixed(1);
			const first = samples[0];

			renderRows.push([
				String(count),
				mode,
				pick("commit"),
				pick("firstPaint"),
				pick("rerender"),
				String(first?.nodes),
				kb(first?.html ?? 0),
			]);
		}
	}

	await browser.close();
	server.close();
	await rm(BENCH, { force: true, recursive: true });

	console.log(`\nBundle size (${SET} for the 3-icon rows), minified, React external. KB.\n`);
	console.log(table(["scenario", "min", "gzip", "brotli"], sizeRows));
	console.log(`\nRender in headless Chromium, median of ${RUNS} runs. ms; markup in KB.\n`);
	console.log(table(["icons", "mode", "commit", "first paint", "re-render", "DOM nodes", "markup KB"], renderRows));
}

await main();
