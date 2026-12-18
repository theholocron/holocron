/**
 * A thin caller under its own name (`id:` on a task entry, #3375): the workflow's `name:` becomes the id, and the
 * concurrency group starts with it, so two callers of one task never share a group (one queued run would cancel the
 * other's). The job keeps its name, so its check context is the task's. Line scan, no regular expression.
 *
 * @param caller - The caller the task would have written under its own name.
 * @param key - The task's workflow key, the caller's `name:` until now.
 * @param id - The name the entry gave.
 */
export function renameCaller(caller: string, key: string, id: string): string {
	let renamed = false;
	return caller
		.split("\n")
		.map((line) => {
			if (!renamed && line === `name: ${key}`) {
				renamed = true;
				return `name: ${id}`;
			}
			const group = line.startsWith("  group: ") ? line.indexOf("${{") : -1;
			return group === -1 ? line : `  group: ${id}-${line.slice(group)}`;
		})
		.join("\n");
}
