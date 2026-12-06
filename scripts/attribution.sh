# shellcheck shell=bash
# AI attribution is not allowed in commit messages (docs/project-setup.md §6).
# Source this file; it is used by the hooks in .githooks/.

AI_NAMES='claude|anthropic|copilot|chatgpt|openai|codex|cursor|gemini|(^|[^a-z])ai([^a-z]|$)'
ATTRIBUTION="co-authored-by:.*($AI_NAMES)|noreply@anthropic\.com|generated with \[?claude|claude-session:"

# Reads text on stdin and prints the offending lines. Succeeds if there are any.
find_attribution() {
    grep -iE "$ATTRIBUTION"
}
