import type { Citation, SourceItem } from '@/context/NotebookContext';

const STOP_WORDS = new Set([
  'the', 'is', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with',
  'how', 'what', 'why', 'where', 'when', 'does', 'do', 'are', 'about', 'can',
  'you', 'tell', 'me', 'from', 'that', 'this', 'it', 'by', 'as', 'at', 'be',
]);

export function retrieveGroundedAnswer(
  query: string,
  activeSources: SourceItem[]
): { text: string; citations: Citation[] } {
  if (!activeSources.length) {
    return {
      text: 'No sources are currently selected. Check at least one source in the left pane to ground the answer.',
      citations: [],
    };
  }

  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const scored: { source: SourceItem; passage: SourceItem['passages'][number]; score: number }[] = [];
  for (const source of activeSources) {
    for (const passage of source.passages) {
      const hay = `${source.title} ${passage.section} ${passage.text}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) {
          score += passage.text.toLowerCase().includes(tok) ? 2 : 1;
        }
      }
      if (score > 0) {
        scored.push({ source, passage, score });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 2);

  if (top.length === 0) {
    const fallback = activeSources[0];
    const p = fallback.passages[0];
    if (!p) {
      return {
        text: `No passages available in ${fallback.title}.`,
        citations: [],
      };
    }
    return {
      text: `I couldn't find an exact keyword match for "${query}" in the selected sources. The closest context is in ${fallback.title} (${p.section}), which notes: ${p.text}`,
      citations: [
        {
          num: 1,
          sourceId: fallback.id,
          sourceTitle: fallback.title,
          passageId: p.id,
          section: p.section,
        },
      ],
    };
  }

  const citations: Citation[] = top.map((item, idx) => ({
    num: idx + 1,
    sourceId: item.source.id,
    sourceTitle: item.source.title,
    passageId: item.passage.id,
    section: item.passage.section,
  }));

  const parts = top.map((item, idx) => {
    const cNum = idx + 1;
    return `${item.passage.text} [${cNum}]`;
  });

  const answerText =
    top.length === 1
      ? `Based on ${top[0].source.title}: ${parts[0]}`
      : `Based on your selected sources, here is what applies:\n\n• ${parts[0]}\n\n• ${parts[1]}`;

  return { text: answerText, citations };
}
