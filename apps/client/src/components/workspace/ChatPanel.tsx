import React, { useRef, useEffect } from 'react';
import { MessageSquare, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MarkdownMessage } from '@/components/workspace/MarkdownMessage';
import type { ChatMessage, Citation } from '@/context/NotebookContext';

interface ChatPanelProps {
  messages: ChatMessage[];
  starterQuestions: string[];
  query: string;
  isThinking: boolean;
  onQueryChange: (q: string) => void;
  onSend: (text?: string) => void;
  onCiteClick: (cite: Citation) => void;
  onLoadOlder?: () => void;
  loadingHistory?: boolean;
}

export function ChatPanel({
  messages,
  starterQuestions,
  query,
  isThinking,
  onQueryChange,
  onSend,
  onCiteClick,
  onLoadOlder,
  loadingHistory,
}: ChatPanelProps) {
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const followMessages = useRef(true);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (container && followMessages.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend();
  };

  return (
    <section className="flex h-[65vh] min-h-[320px] min-w-0 shrink-0 flex-col border-b border-zinc-800 bg-zinc-950 lg:h-auto lg:min-h-0 lg:flex-1 lg:border-b-0 lg:overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Grounded Q&A
          </span>
        </div>
        <span className="text-[11px] text-zinc-500">Click any [n] citation to inspect</span>
      </div>

      <div
        ref={chatScrollRef}
        role="region"
        aria-label="Chat messages"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
        onScroll={(event) => {
          const element = event.currentTarget;
          followMessages.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
        }}
      >
        <div className="px-4 py-4 space-y-4">
          {onLoadOlder && <Button variant="outline" size="sm" onClick={onLoadOlder} disabled={loadingHistory}>
            {loadingHistory ? 'Loading…' : 'Load older messages'}
          </Button>}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.role === 'user'
                  ? 'ml-auto w-fit max-w-[85%] break-words rounded-xl border border-zinc-800 bg-[#1D1E21] px-4 py-2.5 text-sm text-zinc-100'
                  : 'w-fit max-w-[95%] break-words rounded-xl border border-zinc-800/70 bg-[#1D1E21] px-4 py-3 text-sm leading-relaxed text-zinc-200'
              }
            >
              {msg.role === 'assistant' ? (
                <div>
                  <MarkdownMessage text={msg.text} citations={msg.citations} onCiteClick={onCiteClick} />
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-800/60 pt-2.5">
                      {msg.citations.map((c) => (
                        <button
                          key={c.num}
                          type="button"
                          onClick={() => onCiteClick(c)}
                          className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-400 transition-colors hover:border-[#1f6feb]/50 hover:text-zinc-200"
                        >
                          <span className="font-mono text-[#79c0ff]">[{c.num}]</span>
                          <span className="truncate max-w-[140px]">{c.sourceTitle}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <span>{msg.text}</span>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/70 bg-zinc-900/40 px-4 py-2.5 text-xs text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1f6feb]" />
              Retrieving matching passages...
            </div>
          )}
        </div>
      </div>

      {/* Starter questions */}
      {starterQuestions.length > 0 && (
        <div className="shrink-0 border-t border-zinc-800 px-4 py-2 flex flex-wrap gap-1.5">
          {starterQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSend(q)}
              className="rounded-full border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 text-[11px] text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-200"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-zinc-800 p-3 flex items-center gap-2"
      >
        <Textarea
          rows={2}
          placeholder="Ask a question grounded in your sources..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (query.trim() && !isThinking) e.currentTarget.form?.requestSubmit();
            }
          }}
          disabled={isThinking}
          className="min-h-12 resize-y border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!query.trim() || isThinking}
          aria-label="Send question"
          className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b] shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </section>
  );
}
