import React from 'react';
import type { Citation } from '@/context/NotebookContext';

interface CitationBadgeProps {
  citation: Citation;
  onClick: (citation: Citation) => void;
}

export function CitationBadge({ citation, onClick }: CitationBadgeProps) {
  return (
    <button
      type="button"
      onClick={() => onClick(citation)}
      title={`Jump to ${citation.sourceTitle} — ${citation.section}`}
      className="mx-0.5 inline-flex h-[18px] min-w-[20px] items-center justify-center rounded border border-[#1f6feb]/40 bg-[#FFC91F]/15 px-1 font-mono text-[10px] font-medium text-[#79c0ff] align-middle transition-colors hover:bg-[#FFC91F] hover:text-white"
    >
      {citation.num}
    </button>
  );
}

export function renderMessageWithCitations(
  text: string,
  citations: Citation[],
  onCiteClick: (citation: Citation) => void
) {
  if (!citations || citations.length === 0) {
    return <span className="whitespace-pre-line">{text}</span>;
  }

  const parts = text.split(/(\[\d+\])/g);
  return (
    <span className="whitespace-pre-line">
      {parts.map((part, i) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (match) {
          const num = Number(match[1]);
          const cite = citations.find((c) => c.num === num);
          if (cite) {
            return <CitationBadge key={i} citation={cite} onClick={onCiteClick} />;
          }
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </span>
  );
}
