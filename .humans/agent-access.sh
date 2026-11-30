#!/usr/bin/env bash
# The "Agent access" step of ./.humans/setup.sh (spec `tech-agent-secrets`, #2711), kept apart so it can be tested.
#
# `holocron start agent -- <command>` runs an agent's program with the credentials of the `agent` 1Password Environment and
# nothing else. It reads a Service Account's token from an owner-only file, and this step makes that file's directory and
# takes the token into it, so nobody has to remember the modes or paste a secret into a shell:
#
#   - the directory is made mode 700 and the file mode 600 (a looser one that is yours is tightened);
#   - the token is read with a hidden prompt, straight into the file under a restrictive umask: never echoed, never in an
#     argument, never in the shell's history, and gone from the shell's memory when the step ends;
#   - an existing file is never overwritten;
#   - without a terminal nothing is asked (an agent is optional, so a machine without one is not a problem);
#   - `holocron doctor agent` then checks it all (the token file, that the account reaches only the `agent` Environment,
#     and the tokens still to make) when the CLI is built.
#
# Sourced by setup.sh, which supplies `ok`, `bad`, `todo`, `have` and `CHECK` (1 for `doctor`: report only).

# Whether there is a terminal to ask on. A test replaces it.
agent_is_interactive() { [ -t 0 ]; }

# Reads the token without echoing it into the variable `agent_token`. A test replaces it.
agent_ask_token() {
	read -r -s -p "  Service Account token (hidden; Enter to skip): " agent_token
	printf '\n'
}

# The permission bits of a path, as GNU (Linux) or BSD (macOS) stat prints them. GNU first: its `-f` is "filesystem status"
# and succeeds with other output, so trying BSD's `-f` first reads the wrong thing on Linux, while GNU's `-c` is an error on macOS.
agent_mode_of() { stat -c '%a' "$1" 2>/dev/null || stat -f '%Lp' "$1"; }

agent_access() {
	if ! have op; then
		ok "agent access: skipped (the 1Password CLI is not installed, so there is no Service Account to read)"
		return 0
	fi
	local file="${HOLOCRON_AGENT_TOKEN_FILE:-$HOME/.config/holocron/agent.token}"
	local dir
	dir="$(dirname "$file")"

	if [ ! -e "$file" ]; then
		if [ "$CHECK" -eq 1 ] || ! agent_is_interactive; then
			ok "agent access: no token file at $file (optional: only a machine that runs agents has one)"
			return 0
		fi
		printf '  An agent needs its own 1Password Service Account: 1Password.com > Developer > Service Accounts, with read\n'
		printf '  access to the "agent" Environment and nothing else. Its token goes in %s.\n' "$file"
		local agent_token=""
		agent_ask_token
		if [ -z "$agent_token" ]; then
			ok "agent access: skipped (no token given)"
			return 0
		fi
		mkdir -p "$dir" && chmod 700 "$dir"
		# A file on purpose (spec tech-agent-secrets): this repo no longer keeps credentials in the Keychain, whose first-use
		# prompt an unattended machine cannot answer. Mode 600 in a mode 700 directory keeps it from other users; it is not
		# kept from this user's own processes, which the docs say. To rotate it, remove the file and run this again.
		if (umask 077 && set -o noclobber && printf '%s\n' "$agent_token" >"$file"); then
			ok "saved the token to $file (mode 600, in a private directory)"
		else
			bad "could not save the token to $file"
		fi
		agent_token=""
	elif [ "$CHECK" -eq 0 ]; then
		# A file or directory that is yours and open to others is tightened; one that is not yours is left for the doctor.
		if [ -O "$file" ] && [ "$(agent_mode_of "$file")" != "600" ]; then
			chmod 600 "$file" && ok "tightened $file to mode 600"
		fi
		if [ -O "$dir" ] && [ "$(agent_mode_of "$dir")" != "700" ]; then
			chmod 700 "$dir" && ok "tightened $dir to mode 700"
		fi
	fi

	if [ -e "$file" ] && have pnpm && [ -e cli/cli/dist ]; then
		local report
		if report="$(pnpm exec holocron doctor agent 2>&1)"; then
			ok "holocron doctor agent passed"
		else
			bad "holocron doctor agent found a problem with the agent setup"
		fi
		printf '%s\n' "$report" | sed 's/^/      /'
	fi
}
