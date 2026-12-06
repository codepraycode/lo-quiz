/** AI attribution is not allowed in commits or PR text (docs/project-setup.md §7). */
const PATTERNS = [
    /co-authored-by:.*(claude|anthropic|copilot|chatgpt|openai|codex|cursor|gemini|\bai\b)/i,
    /noreply@anthropic\.com/i,
    /generated with \[?claude/i,
    /claude-session:/i,
];

export function findAttribution(text: string): string[] {
    return text.split("\n").filter((line) => PATTERNS.some((pattern) => pattern.test(line)));
}
