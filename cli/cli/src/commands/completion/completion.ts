import type { CompletionShell } from "./completion.type.js";

/**
 * The script that makes `shell` ask the binary for completions: yargs answers `--get-yargs-completions <words>` with
 * the commands and options that fit. Plain text, no side effects; the user sources it or saves it where the shell
 * looks. The bash form avoids `mapfile` so it works with the bash 3.2 macOS ships.
 */
export const completionScript = (shell: CompletionShell, name = "holocron"): string => {
	const id = name.replace(/\W/g, "_");
	if (shell === "zsh") {
		return `#compdef ${name}
###-begin-${name}-completions-###
# Save as _${name} in a directory of $fpath, or run: source <(${name} completion --shell zsh)
_${id}_completions()
{
  local reply
  local si=$IFS
  IFS=$'\\n' reply=($(COMP_CWORD="$((CURRENT-1))" COMP_LINE="$BUFFER" COMP_POINT="$CURSOR" ${name} --get-yargs-completions "\${words[@]}"))
  IFS=$si
  if [[ \${#reply} -gt 0 ]]; then
    _describe 'values' reply
  else
    _default
  fi
}
if [[ "\${zsh_eval_context[-1]}" == "loadautofunc" ]]; then
  _${id}_completions "$@"
else
  compdef _${id}_completions ${name}
fi
###-end-${name}-completions-###
`;
	}
	return `###-begin-${name}-completions-###
# Add to ~/.bashrc: source <(${name} completion --shell bash)
_${id}_completions()
{
  local cur_word args type_list
  cur_word="\${COMP_WORDS[COMP_CWORD]}"
  args=("\${COMP_WORDS[@]}")
  type_list=$(${name} --get-yargs-completions "\${args[@]}")
  COMPREPLY=($(compgen -W "\${type_list}" -- "\${cur_word}"))
  return 0
}
complete -o bashdefault -o default -F _${id}_completions ${name}
###-end-${name}-completions-###
`;
};
