import ReactMarkdown from 'react-markdown';
import { CitationBadge } from '@/components/workspace/CitationBadge';
import type { Citation } from '@/context/NotebookContext';

type MarkdownNode = {
  type: string;
  value?: string;
  url?: string;
  children?: MarkdownNode[];
};

// Turn citation markers in text into links, leaving code and existing links intact.
function remarkCitations() {
  return (tree: MarkdownNode) => {
    const visit = (node: MarkdownNode) => {
      if (!node.children || node.type === 'link' || node.type === 'linkReference') return;
      node.children = node.children.flatMap((child): MarkdownNode[] => {
        if (child.type !== 'text' || !child.value) {
          visit(child);
          return [child];
        }
        return child.value.split(/(\[\d+\])/g).filter(Boolean).map((part) => {
          const marker = part.match(/^\[(\d+)\]$/);
          return marker
            ? { type: 'link', url: `#citation-${marker[1]}`, children: [{ type: 'text', value: part }] }
            : { type: 'text', value: part };
        });
      });
    };
    visit(tree);
  };
}

export function MarkdownMessage({ text, citations, onCiteClick }: {
  text: string;
  citations: Citation[];
  onCiteClick: (citation: Citation) => void;
}) {
  return (
    <div className="space-y-3 break-words text-sm leading-relaxed [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_strong]:font-semibold [&_blockquote]:border-l-2 [&_blockquote]:border-zinc-700 [&_blockquote]:pl-3 [&_blockquote]:text-zinc-400 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-zinc-950 [&_pre]:p-3 [&_code]:font-mono [&_code]:text-xs">
      <ReactMarkdown
        remarkPlugins={[remarkCitations]}
        components={{
          a({ href, children }) {
            const marker = href?.match(/^#citation-(\d+)$/);
            if (marker) {
              const citation = citations.find((item) => item.num === Number(marker[1]));
              return citation ? <CitationBadge citation={citation} onClick={onCiteClick} /> : <>{children}</>;
            }
            return <a href={href} className="text-[#79c0ff] underline underline-offset-2">{children}</a>;
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
