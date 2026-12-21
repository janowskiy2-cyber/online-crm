export function stripLeadingEmoji(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/^[\u{1F300}-\u{1FAFF}\u{2300}-\u{27BF}\uFE0F\u200D]+\s*/gu, '')
    .trim() || raw;
}
