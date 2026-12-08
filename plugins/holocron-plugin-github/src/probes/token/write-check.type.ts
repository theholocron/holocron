/**
 * What a write check came back with: the write worked and changed nothing (`proved`), GitHub refused it (`refused`),
 * there was nothing safe to write to or no way to do it without risk (`unchecked`), or the request broke (`error`).
 */
export interface WriteOutcome {
	kind: "proved" | "refused" | "unchecked" | "error";
	detail: string;
}
