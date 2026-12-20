/** The shells `holocron completion` writes a script for. */
export type CompletionShell = "bash" | "zsh";

export const COMPLETION_SHELLS: readonly CompletionShell[] = ["bash", "zsh"];
