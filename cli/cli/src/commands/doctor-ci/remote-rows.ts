import type { CheckRow } from "@theholocron/kyber/ui";

import type { CiWorkflowFile, RemoteFetch } from "./doctor-ci.type.js";
import { frozenRow } from "./frozen-row.js";
import { refsRow } from "./refs-row.js";
import { tagRow } from "./tag-row.js";

/** The rows of `doctor ci --remote`: the tag, what the callers name at it, and the frozen copies. All read public URLs only. */
export async function remoteRows(workflows: readonly CiWorkflowFile[], read: RemoteFetch): Promise<CheckRow[]> {
	return [await tagRow(read), await refsRow(workflows, read), await frozenRow(read)];
}
