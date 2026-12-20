#!/usr/bin/env bash
# Sets up a development environment for this repo on a fresh clone: Homebrew packages, Node, pnpm, git identity, the
# dependency install and the build that makes the `holocron` CLI exist, and, on a machine that runs agents, the private
# file for the agent's Service Account token. Safe to run again: it installs only what is missing and upgrades what
# Homebrew and gh already manage. `doctor` changes nothing and reports what is missing.
#
#   ./.humans/setup.sh                  set everything up, upgrading what is already installed
#   ./.humans/setup.sh --no-upgrade     the same, but leave installed tools at their version
#   ./.humans/setup.sh doctor           report only
set -uo pipefail

CHECK=0
UPGRADE=1
for arg in "$@"; do
	case "$arg" in
		doctor) CHECK=1 ;;
		--no-upgrade) UPGRADE=0 ;;
		-h | --help)
			sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
			exit 0
			;;
		*)
			echo "unknown argument: $arg (try --help)" >&2
			exit 2
			;;
	esac
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

failed=()
manual=()

ok() { printf '  \033[32m✔\033[0m %s\n' "$1"; }
bad() {
	printf '  \033[31m✗\033[0m %s\n' "$1"
	failed+=("$1")
}
todo() {
	printf '  \033[33m→\033[0m %s\n' "$1"
	manual+=("$1")
}
step() { printf '\n\033[1m%s\033[0m\n' "$1"; }
have() { command -v "$1" >/dev/null 2>&1; }

# The strictest `engines.node` minimum in the workspace, so the version needed is never written down twice.
node_minimum() {
	find . -maxdepth 4 -name package.json -not -path '*/node_modules/*' -print0 |
		xargs -0 grep -h '"node": ">=' 2>/dev/null |
		sed -E 's/.*">=([0-9.]+)".*/\1/' |
		sort -V | tail -1
}

version_at_least() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -1)" = "$2" ]; }

step "Homebrew packages"
# `brew bundle` would install a second copy of a tool that is already on the PATH from somewhere else, so a Brewfile line
# is installed only when its command is missing: `brew "gh"` is the command gh, `cask "x" # bin: y` is the command y.
missing=()
present=()
while IFS= read -r line; do
	case "$line" in
		brew\ \"* | cask\ \"*) ;;
		*) continue ;;
	esac
	kind="${line%% *}"
	name="${line#*\"}"
	name="${name%%\"*}"
	bin="$name"
	case "$line" in *"# bin: "*) bin="${line##*# bin: }" ;; esac
	if have "$bin"; then
		ok "$bin"
		present+=("$kind:$name")
	else
		missing+=("$kind:$name")
	fi
done <.humans/Brewfile

if [ "${#missing[@]}" -eq 0 ]; then
	:
elif [ "$(uname -s)" != "Darwin" ]; then
	todo "Not macOS: install ${missing[*]#*:} with your package manager (see .humans/Brewfile)."
elif ! have brew; then
	bad "Homebrew is not installed, and ${missing[*]#*:} are missing. Install it from https://brew.sh, then run this again."
elif [ "$CHECK" -eq 1 ]; then
	bad "not installed: ${missing[*]#*:} (run ./.humans/setup.sh to install them)"
else
	for entry in "${missing[@]}"; do
		flag=()
		[ "${entry%%:*}" = "cask" ] && flag=(--cask)
		if brew install ${flag[@]+"${flag[@]}"} "${entry#*:}"; then ok "installed ${entry#*:}"; else bad "brew install ${entry#*:} failed"; fi
	done
fi

# Upgrade what Homebrew itself installed. A tool on the PATH from somewhere else (the 1Password installer, an older prefix)
# is not Homebrew's to upgrade, so only the names `brew list` shows are touched, and `brew upgrade` skips what is current.
# A failed upgrade is reported but never stops the run.
brew_upgrade() {
	local kind_flag="$1" label="$2"
	shift 2
	[ "$#" -gt 0 ] || return 0
	if brew upgrade "$kind_flag" "$@"; then ok "upgraded $label (if newer)"; else todo "brew upgrade $kind_flag $* failed; run it by hand"; fi
}
if [ "$CHECK" -eq 0 ] && [ "$UPGRADE" -eq 1 ] && [ "$(uname -s)" = "Darwin" ] && have brew; then
	formulae=()
	casks=()
	installed_formulae="$(brew list --formula -1 2>/dev/null)"
	installed_casks="$(brew list --cask -1 2>/dev/null)"
	for entry in ${present[@]+"${present[@]}"}; do
		name="${entry#*:}"
		short="${name##*/}"
		if [ "${entry%%:*}" = "cask" ]; then
			printf '%s\n' "$installed_casks" | grep -qx "$short" && casks+=("$name")
		else
			printf '%s\n' "$installed_formulae" | grep -qx "$short" && formulae+=("$name")
		fi
	done
	brew_upgrade --formula "Homebrew formulae" ${formulae[@]+"${formulae[@]}"}
	brew_upgrade --cask "Homebrew casks" ${casks[@]+"${casks[@]}"}
fi

step "GitHub CLI extensions"
# gh-stack manages stacked PRs (`gh stack`); it is a gh extension, so it needs gh first.
if ! have gh; then
	bad "gh is not installed, so the gh-stack extension cannot be checked (see .humans/Brewfile)"
elif gh extension list 2>/dev/null | grep -q 'github/gh-stack'; then
	ok "gh-stack"
	if [ "$CHECK" -eq 0 ] && [ "$UPGRADE" -eq 1 ]; then
		if gh extension upgrade gh-stack >/dev/null 2>&1; then ok "gh-stack is up to date"; else todo "gh extension upgrade gh-stack failed; run it by hand"; fi
	fi
elif [ "$CHECK" -eq 1 ]; then
	bad "gh-stack is not installed (run ./.humans/setup.sh to install it)"
elif gh extension install github/gh-stack; then
	ok "installed gh-stack"
else
	bad "gh extension install github/gh-stack failed"
fi

step "Postman CLI"
# `holocron export requests --to postman` runs `postman collection migrate`, so it needs the Postman CLI. It is a Homebrew
# cask, installed here (not in the Brewfile) so that a machine that never exports the collections is not asked for it.
if have postman; then
	ok "postman"
	if [ "$CHECK" -eq 0 ] && [ "$UPGRADE" -eq 1 ] && have brew && brew list --cask -1 2>/dev/null | grep -qx postman-cli; then
		brew_upgrade --cask "postman-cli" postman-cli
	fi
elif [ "$CHECK" -eq 1 ]; then
	bad "postman is not installed (run ./.humans/setup.sh to install it)"
elif [ "$(uname -s)" = "Darwin" ] && have brew; then
	if brew install --cask postman-cli; then ok "installed postman"; else bad "brew install --cask postman-cli failed"; fi
else
	todo "Install the Postman CLI: https://learning.postman.com/docs/postman-cli/postman-cli-installation/ (macOS: brew install --cask postman-cli)"
fi

step "Destructive command guard"
# A repo that opts in with `agent: ["claude", { dcg: true }]` in holocron.config.ts has a `PreToolUse` hook in .claude/settings.json
# that runs `dcg` before every Bash call (#374), so each clone needs the binary. It is not in Homebrew and its installer
# is a script from the tool's own repository, which this script does not pipe into a shell for you: read it, then run it.
if ! grep -qs '"command": *"[^"]*dcg' .claude/settings.json; then
	ok "dcg is not wired into this repo's Claude settings"
elif have dcg; then
	ok "dcg"
elif [ "$CHECK" -eq 1 ]; then
	bad "dcg is not installed, and .claude/settings.json runs it before every Bash call (see .humans/README.md)"
else
	todo "Install dcg (its installer is at https://github.com/Dicklesworthstone/destructive_command_guard, read it before you run it): curl -fsSL https://raw.githubusercontent.com/Dicklesworthstone/destructive_command_guard/main/install.sh | bash -s -- --easy-mode"
fi

step "Node and pnpm"
need="$(node_minimum)"
if ! have node; then
	bad "node is not installed. Install Node ${need:-22} or newer (for example with n, nvm or fnm)."
else
	have_node="$(node -p 'process.versions.node')"
	if [ -n "$need" ] && ! version_at_least "$have_node" "$need"; then
		bad "node $have_node is older than the $need the workspace needs. Upgrade Node (for example: n $need)."
	else
		ok "node $have_node"
	fi
	if have pnpm; then
		ok "pnpm $(pnpm --version 2>/dev/null)"
	elif [ "$CHECK" -eq 1 ]; then
		bad "pnpm is not available (run ./.humans/setup.sh to enable it with corepack)"
	elif have corepack && corepack enable >/dev/null 2>&1 && have pnpm; then
		ok "pnpm $(pnpm --version 2>/dev/null) (enabled with corepack)"
	else
		bad "pnpm is not available. Run: corepack enable"
	fi
fi

step "Git"
if [ -n "$(git config user.name)" ] && [ -n "$(git config user.email)" ]; then
	ok "git identity: $(git config user.name) <$(git config user.email)>"
else
	bad "git user.name and user.email are not set (commits are signed off with them: git commit -s)"
fi

step "Accounts"
if have gh && gh auth status >/dev/null 2>&1; then
	ok "gh is signed in"
else
	todo "Sign in to GitHub: gh auth login"
fi
if have op && op whoami >/dev/null 2>&1; then
	ok "op is signed in"
else
	todo "Turn on the 1Password CLI integration (1Password app > Settings > Developer > Integrate with 1Password CLI), then: op whoami"
fi

# Starlight ships TypeScript source and reaches `@astrojs/markdown-remark` (a dependency of `@astrojs/mdx`) only through
# pnpm's hoisted folder. An install made before the lockfile listed it keeps no link there, `pnpm install` finds nothing
# to do, and `astro-config`'s typecheck fails locally while CI, which installs fresh, passes (#1717). Only `--force`
# relinks it.
hoist_link=node_modules/.pnpm/node_modules/@astrojs/markdown-remark
stale_hoist() {
	grep -q "^  '@astrojs/markdown-remark@" pnpm-lock.yaml 2>/dev/null && [ -d node_modules/.pnpm ] && [ ! -e "$hoist_link" ]
}
stale_hoist_message="node_modules lacks the hoisted link that astro-config's typecheck needs (a stale install; CI is not affected)"

step "Dependencies and the holocron CLI"
if ! have pnpm; then
	bad "skipped: pnpm is not available"
elif [ "$CHECK" -eq 1 ]; then
	if [ -d node_modules ]; then ok "dependencies are installed"; else bad "pnpm install has not been run"; fi
	if stale_hoist; then bad "$stale_hoist_message; run ./.humans/setup.sh, or: pnpm install --force"; fi
	if [ -e cli/cli/dist ]; then ok "the CLI is built"; else bad "pnpm build has not been run"; fi
elif pnpm install --frozen-lockfile && pnpm build; then
	ok "installed and built; try: pnpm exec holocron --help"
	if stale_hoist; then
		if pnpm install --frozen-lockfile --force && ! stale_hoist; then ok "relinked the hoisted packages (pnpm install --force)"; else bad "$stale_hoist_message, and pnpm install --force did not fix it"; fi
	fi
else
	bad "pnpm install or pnpm build failed"
fi

step "Figxit completion"
# Figxit (the terminal autocomplete app) reads a spec per command from ~/.config/figxit/specs. `figxit/gen-holocron-spec.mjs`
# builds the one for `holocron` from the CLI's own `--help`, so it needs the build above, and it takes about a minute, so it
# runs only when the spec is missing or older than the built CLI. A machine without Figxit is not asked for it.
figxit_specs="${FIGXIT_USER_SPECS:-${XDG_CONFIG_HOME:-$HOME/.config}/figxit/specs}"
if [ ! -d /Applications/Figxit.app ] && [ ! -d "$HOME/Applications/Figxit.app" ] && [ ! -d "$(dirname "$figxit_specs")" ]; then
	ok "Figxit is not installed; no completion spec needed"
elif [ ! -e cli/cli/dist/cli.mjs ]; then
	if [ "$CHECK" -eq 1 ]; then bad "the CLI is not built, so the Figxit spec cannot be made"; else bad "skipped: the CLI is not built"; fi
elif [ -e "$figxit_specs/holocron.js" ] && [ "$figxit_specs/holocron.js" -nt cli/cli/dist/cli.mjs ]; then
	ok "Figxit spec is current ($figxit_specs/holocron.js)"
elif [ "$CHECK" -eq 1 ]; then
	bad "the Figxit spec for holocron is missing or older than the CLI (run ./.humans/setup.sh)"
elif ! have node; then
	bad "skipped: node is not available"
elif node .humans/figxit/gen-holocron-spec.mjs; then
	ok "wrote the Figxit spec; open a new shell tab to use it"
else
	bad "the Figxit spec could not be generated"
fi
# `pnpm exec holocron ...` and `pnpm holocron ...` complete through the holocron spec: figxit/pnpm.js extends Figxit's own
# pnpm spec. A pnpm.js of yours without the holocron-managed line is never replaced.
if [ -d /Applications/Figxit.app ] || [ -d "$HOME/Applications/Figxit.app" ] || [ -d "$(dirname "$figxit_specs")" ]; then
	pnpm_spec="$figxit_specs/pnpm.js"
	if [ -e "$pnpm_spec" ] && ! grep -q '^// holocron-managed Figxit spec' "$pnpm_spec"; then
		ok "left your own Figxit pnpm spec alone ($pnpm_spec); see .humans/README.md to add holocron to it"
	elif [ -e "$pnpm_spec" ] && cmp -s .humans/figxit/pnpm.js "$pnpm_spec"; then
		ok "Figxit pnpm spec is current ($pnpm_spec)"
	elif [ "$CHECK" -eq 1 ]; then
		bad "the Figxit pnpm spec is missing or out of date (run ./.humans/setup.sh)"
	elif mkdir -p "$figxit_specs" && cp .humans/figxit/pnpm.js "$pnpm_spec" && chmod 644 "$pnpm_spec"; then
		ok "wrote the Figxit pnpm spec; open a new shell tab to use it"
	else
		bad "the Figxit pnpm spec could not be written"
	fi
fi

step "Agent access"
# What `holocron start agent` needs (spec `tech-agent-secrets`): a private directory and file for the agent's Service Account
# token, taken with a hidden prompt, then `holocron doctor agent`. It runs after the CLI is built, which the doctor needs.
# shellcheck source=agent-access.sh
. "$ROOT/.humans/agent-access.sh"
agent_access

printf '\n'
if [ "${#manual[@]}" -gt 0 ]; then
	echo "Still to do by hand:"
	printf '  - %s\n' "${manual[@]}"
fi
if [ "${#failed[@]}" -gt 0 ]; then
	echo "Needs attention:"
	printf '  - %s\n' "${failed[@]}"
	exit 1
fi
echo "Ready. Next: pnpm exec holocron doctor"
