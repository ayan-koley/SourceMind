// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Sparkles,
  Plus,
  FileText,
  Globe,
  StickyNote,
  CheckSquare,
  Square,
  Send,
  Copy,
  Check,
  Trash2,
  X,
  Sun,
  Moon,
  Upload,
  Link2,
  AlignLeft,
  PanelLeftClose,
  PanelRightClose,
  PanelLeftOpen,
  PanelRightOpen,
  ChevronDown,
  BookOpen,
  FolderPlus,
  MapPin,
  Search,
  ExternalLink,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { INITIAL_NOTEBOOKS as WORKSPACE_SEED } from "@/data/workspaceData";
import {
  retrieveRelevantPassages as retrieveWorkspacePassages,
  splitIntoPassages as splitWorkspacePassages,
} from "@/lib/passage-retrieval";
import { useNavigate } from "react-router";

// --- STORAGE KEY ---
const STORAGE_KEY = "notebooklm_clone_v2_data";

// --- INITIAL SAMPLE NOTEBOOKS ---
const INITIAL_NOTEBOOKS = [
  {
    id: "nb-ai",
    title: "Modern AI Architectures",
    description:
      "Transformers, Mixture of Experts (MoE), and test-time reasoning compute.",
    createdAt: "2 days ago",
    sources: [
      {
        id: "src-ai-1",
        title: "Attention Is All You Need (Summary)",
        type: "text",
        dateAdded: "2 days ago",
        selected: true,
        content: `The Transformer architecture dispenses with recurrence and convolutions entirely, relying solely on self-attention mechanisms to draw global dependencies between input and output.

Multi-Head Self-Attention allows the model to jointly attend to information from different representation subspaces at different positions. With a single attention head, averaging inhibits this capability.

Since there is no recurrence in the Transformer, sinusoidal positional encodings are added to the input embeddings to retain sequence order and relative token distance.

Unlike recurrent neural networks (RNNs), Transformers process all tokens in parallel during training. This parallelization dramatically reduces training time on modern GPU and TPU clusters and laid the foundation for GPT, BERT, and Gemini.`,
      },
      {
        id: "src-ai-2",
        title: "Scaling Laws & Mixture of Experts",
        type: "url",
        url: "https://ai-research.example/moe-scaling-2025",
        dateAdded: "Yesterday",
        selected: true,
        content: `As frontier models scale past hundreds of billions of parameters, dense activation becomes prohibitively expensive during both training and inference. Sparse Mixture of Experts (MoE) solves this bottleneck.

A learned gating network, often called a router, evaluates each incoming token and activates only the top-k specialized feed-forward expert networks, typically 2 experts per token.

Total model capacity grows massively while active FLOPs per token remain relatively low. However, load balancing across experts during training and higher VRAM requirements to hold all weights remain key engineering challenges.`,
      },
      {
        id: "src-ai-3",
        title: "Test-Time Compute & Reasoning Models",
        type: "text",
        dateAdded: "5 hours ago",
        selected: true,
        content: `For years, the primary lever for AI capability was pre-training scale—using more data and more parameters. Now a second scaling law is emerging: test-time compute.

Instead of forcing a model to produce the final answer on the first token immediately, reasoning models allocate extra inference compute to generate internal chains of thought, explore solution trees, critique their own steps, and backtrack from dead ends.

Combined with reinforcement learning on verifiable tasks such as coding and mathematics, test-time compute unlocks major leaps in reliability without necessarily requiring a 10x larger base model.`,
      },
    ],
    messages: [],
  },
  {
    id: "nb-ds",
    title: "Distributed Systems Notes",
    description:
      "CAP theorem, Raft consensus, replication, and eventual consistency.",
    createdAt: "1 week ago",
    sources: [
      {
        id: "src-ds-1",
        title: "CAP Theorem & Consistency Models",
        type: "text",
        dateAdded: "1 week ago",
        selected: true,
        content: `The CAP theorem states that a distributed data store can simultaneously provide at most two of the following three guarantees: Consistency, Availability, and Partition Tolerance.

Because network partitions are unavoidable in real-world distributed systems, engineers must choose between Consistency (CP) and Availability (AP) whenever a partition occurs.

CP systems reject requests on the minority side of a partition to prevent stale reads, whereas AP systems continue serving requests and rely on conflict resolution strategies like Last-Write-Wins or CRDTs after the network heals.`,
      },
      {
        id: "src-ds-2",
        title: "Raft Consensus Algorithm Overview",
        type: "url",
        url: "https://raft.github.io/summary",
        dateAdded: "4 days ago",
        selected: true,
        content: `Raft is a consensus algorithm designed to be easier to understand than Paxos while offering equivalent fault tolerance and performance. It decomposes consensus into leader election, log replication, and safety.

Every server in a Raft cluster is in one of three states: Leader, Follower, or Candidate. All client writes flow through the Leader, which appends commands to its log and replicates them to Followers.

An entry is considered committed once it has been safely replicated to a quorum (majority) of nodes in the cluster. If a Follower stops receiving heartbeats, it triggers a new leader election with an incremented term number.`,
      },
    ],
    messages: [],
  },
];

// --- HELPER: SPLIT DOCUMENT INTO INDEXED PARAGRAPHS ---
function splitIntoPassages(content) {
  return content
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((text, idx) => ({
      paragraphNumber: idx + 1,
      text,
    }));
}

// --- HELPER: CLIENT-SIDE KEYWORD / TF-IDF-STYLE PASSAGE RETRIEVAL ---
const STOP_WORDS = new Set([
  "the",
  "is",
  "at",
  "which",
  "on",
  "a",
  "an",
  "and",
  "or",
  "for",
  "to",
  "in",
  "of",
  "with",
  "by",
  "as",
  "are",
  "be",
  "this",
  "that",
  "it",
  "from",
  "how",
  "what",
  "why",
  "when",
  "where",
  "does",
  "do",
  "can",
  "could",
  "about",
  "tell",
  "me",
  "explain",
  "your",
]);

function retrieveRelevantPassages(query, activeSources) {
  const queryTerms = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const candidates = [];

  activeSources.forEach((source) => {
    const passages = splitIntoPassages(source.content);
    passages.forEach((passage) => {
      const lowerText = passage.text.toLowerCase();
      let score = 0;
      const matchedTerms = [];

      queryTerms.forEach((term) => {
        const regex = new RegExp(`\\b${term}`, "g");
        const matches = lowerText.match(regex);
        if (matches) {
          score += matches.length * (term.length > 5 ? 2 : 1);
          if (!matchedTerms.includes(term)) matchedTerms.push(term);
        }
      });

      // Fallback score so empty/broad queries still return useful top passages
      if (queryTerms.length === 0) {
        score = 1;
      }

      candidates.push({
        sourceId: source.id,
        sourceTitle: source.title,
        sourceType: source.type,
        paragraphNumber: passage.paragraphNumber,
        text: passage.text,
        score,
        matchedTerms,
      });
    });
  });

  candidates.sort((a, b) => b.score - a.score);

  const bestMatches = candidates.filter((c) => c.score > 0).slice(0, 3);
  return bestMatches.length > 0 ? bestMatches : candidates.slice(0, 2);
}

// --- HELPER: SOURCE ICON ---
const SourceIcon = ({ type, className = "w-4 h-4" }) => {
  if (type === "url") return <Globe className={`${className} text-blue-500`} />;
  if (type === "file")
    return <FileText className={`${className} text-emerald-500`} />;
  return <StickyNote className={`${className} text-amber-500`} />;
};

function createFallbackNotebook(notebookId: string) {
  let title = "New Notebook";
  let description = "Custom research notebook.";

  try {
    const saved = localStorage.getItem("sourcemind_notebooks");
    const notebooks = saved ? JSON.parse(saved) : [];
    const match = Array.isArray(notebooks)
      ? notebooks.find((notebook) => notebook.id === notebookId)
      : null;
    if (match) {
      title = match.title || title;
      description = match.description || description;
    }
  } catch {
    // Use the fallback values.
  }

  return {
    id: notebookId,
    title,
    description,
    createdAt: "Just now",
    sources: [],
    messages: [],
  };
}

// --- MAIN APPLICATION ---
interface NotebookWorkspaceProps {
  notebookId?: string;
  onBackToLibrary?: () => void;
}

export default function NotebookWorkspace({
  notebookId,
  onBackToLibrary,
}: NotebookWorkspaceProps) {

  const navigate = useNavigate();
  // Load initial state from localStorage
  const [notebooks, setNotebooks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (
            notebookId &&
            !parsed.some((notebook) => notebook.id === notebookId)
          ) {
            return [createFallbackNotebook(notebookId), ...parsed];
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to default seed data
    }
    return notebookId
      ? [createFallbackNotebook(notebookId), ...WORKSPACE_SEED]
      : WORKSPACE_SEED;
  });

  const [activeNotebookId, setActiveNotebookId] = useState(() => {
    if (
      notebookId &&
      notebooks.some((notebook) => notebook.id === notebookId)
    ) {
      return notebookId;
    }
    return notebooks[0]?.id || WORKSPACE_SEED[0].id;
  });

  // UI & Layout State
  const [darkMode, setDarkMode] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  // Modals State
  const [showNewNotebookModal, setShowNewNotebookModal] = useState(false);
  const [newNbTitle, setNewNbTitle] = useState("");
  const [newNbDesc, setNewNbDesc] = useState("");

  const [showAddSourceModal, setShowAddSourceModal] = useState(false);
  const [addSourceTab, setAddSourceTab] = useState("paste"); // 'paste' | 'url' | 'file'
  const [newSrcTitle, setNewSrcTitle] = useState("");
  const [newSrcContent, setNewSrcContent] = useState("");
  const [newSrcUrl, setNewSrcUrl] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Chat & Citation Viewer State
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [hoveredCitation, setHoveredCitation] = useState(null); // { msgId, index }

  // Right Panel: Document Viewer State
  const [viewerSourceId, setViewerSourceId] = useState(null);
  const [highlightedPassage, setHighlightedPassage] = useState(null); // { sourceId, paragraphNumber, terms, excerpt }

  const chatEndRef = useRef(null);
  const passageRefs = useRef({});
  const fileInputRef = useRef(null);

  // Persist to localStorage whenever notebooks change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks));
    } catch {
      // Ignore quota errors
    }
  }, [notebooks]);

  // Derived active notebook
  const activeNotebook = useMemo(() => {
    return notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0];
  }, [notebooks, activeNotebookId]);

  const activeSources = useMemo(() => {
    return (activeNotebook?.sources || []).filter((s) => s.selected);
  }, [activeNotebook]);

  const allSelected =
    activeNotebook?.sources?.length > 0 &&
    activeSources.length === activeNotebook.sources.length;

  const viewedSource = useMemo(() => {
    if (!activeNotebook) return null;
    return (
      activeNotebook.sources.find((s) => s.id === viewerSourceId) ||
      activeNotebook.sources[0] ||
      null
    );
  }, [activeNotebook, viewerSourceId]);

  const viewedPassages = useMemo(() => {
    return viewedSource ? splitWorkspacePassages(viewedSource.content) : [];
  }, [viewedSource]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeNotebook?.messages?.length, isTyping]);

  // Auto-scroll directly to the cited paragraph inside Document Viewer
  useEffect(() => {
    if (highlightedPassage && viewerSourceId === highlightedPassage.sourceId) {
      const key = `${highlightedPassage.sourceId}-p-${highlightedPassage.paragraphNumber}`;
      const timer = setTimeout(() => {
        const el = passageRefs.current[key];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [highlightedPassage, viewerSourceId, rightOpen]);

  // --- SUGGESTED QUESTIONS PER NOTEBOOK ---
  const suggestedQuestions = useMemo(() => {
    if (!activeNotebook || activeSources.length === 0) return [];
    if (activeNotebook.id === "nb-ai") {
      return [
        "How does the Transformer improve upon RNNs?",
        "How does Mixture of Experts save FLOPs?",
        "What is test-time compute in reasoning models?",
      ];
    }
    if (activeNotebook.id === "nb-ds") {
      return [
        "What does the CAP theorem state during partitions?",
        "How does Raft elect a leader and commit entries?",
        "Compare CP vs AP systems in distributed stores.",
      ];
    }
    return [
      `Summarize the key points from ${activeSources[0].title}`,
      "What are the most important concepts across my active sources?",
    ];
  }, [activeNotebook, activeSources]);

  // --- NOTEBOOK CRUD ---
  const handleCreateNotebook = (e) => {
    e.preventDefault();
    if (!newNbTitle.trim()) return;
    const newNb = {
      id: `nb-${Date.now()}`,
      title: newNbTitle.trim(),
      description: newNbDesc.trim() || "Custom research notebook.",
      createdAt: "Just now",
      sources: [],
      messages: [],
    };
    setNotebooks((prev) => [newNb, ...prev]);
    setActiveNotebookId(newNb.id);
    setViewerSourceId(null);
    setHighlightedPassage(null);
    setShowNewNotebookModal(false);
    setNewNbTitle("");
    setNewNbDesc("");
    setSwitcherOpen(false);
  };

  const handleDeleteNotebook = (id, e) => {
    e.stopPropagation();
    if (notebooks.length <= 1) return;
    const next = notebooks.filter((nb) => nb.id !== id);
    setNotebooks(next);
    if (activeNotebookId === id) {
      setActiveNotebookId(next[0].id);
      setViewerSourceId(null);
      setHighlightedPassage(null);
    }
  };

  // --- SOURCE CRUD ---
  const toggleSource = (sourceId) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook.id
          ? {
              ...nb,
              sources: nb.sources.map((s) =>
                s.id === sourceId ? { ...s, selected: !s.selected } : s,
              ),
            }
          : nb,
      ),
    );
  };

  const toggleSelectAll = () => {
    const nextVal = !allSelected;
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook.id
          ? {
              ...nb,
              sources: nb.sources.map((s) => ({ ...s, selected: nextVal })),
            }
          : nb,
      ),
    );
  };

  const deleteSource = (sourceId, e) => {
    e.stopPropagation();
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook.id
          ? { ...nb, sources: nb.sources.filter((s) => s.id !== sourceId) }
          : nb,
      ),
    );
    if (viewerSourceId === sourceId) {
      setViewerSourceId(null);
      setHighlightedPassage(null);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    setUploadError("");
    if (!file) return;
    if (!file.name.endsWith(".txt") && !file.name.endsWith(".md")) {
      setUploadError("Please upload a .txt or .md file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setNewSrcTitle(file.name);
      setNewSrcContent(String(event.target?.result || ""));
    };
    reader.onerror = () => setUploadError("Failed to read the selected file.");
    reader.readAsText(file);
  };

  const handleAddSource = (e) => {
    e.preventDefault();
    let content = newSrcContent.trim();
    let title = newSrcTitle.trim();

    if (addSourceTab === "url") {
      if (!newSrcUrl.trim()) return;
      title = title || newSrcUrl.replace(/^https?:\/\//, "").slice(0, 38);
      if (!content) {
        content = `Source imported from ${newSrcUrl.trim()}.\n\nPaste the article text in the content field when importing to enable full paragraph-level citation retrieval and highlighting inside the Document Viewer.`;
      }
    } else if (!content) {
      setUploadError("Please enter or upload some text content.");
      return;
    }

    const newSrc = {
      id: `src-${Date.now()}`,
      title: title || "Untitled Resource",
      type:
        addSourceTab === "url"
          ? "url"
          : addSourceTab === "file"
            ? "file"
            : "text",
      url: addSourceTab === "url" ? newSrcUrl.trim() : undefined,
      dateAdded: "Just now",
      selected: true,
      content,
    };

    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook.id
          ? { ...nb, sources: [newSrc, ...nb.sources] }
          : nb,
      ),
    );
    setViewerSourceId(newSrc.id);
    setShowAddSourceModal(false);
    setNewSrcTitle("");
    setNewSrcContent("");
    setNewSrcUrl("");
    setUploadError("");
  };

  // --- CHAT & RETRIEVAL ---
  const handleSendMessage = (overrideText) => {
    const query = (overrideText || inputValue).trim();
    if (!query || isTyping || activeSources.length === 0) return;

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook.id
          ? { ...nb, messages: [...nb.messages, userMsg] }
          : nb,
      ),
    );
    setInputValue("");
    setIsTyping(true);

    setTimeout(() => {
      const matches = retrieveWorkspacePassages(query, activeSources);
      const citations = matches.map((m, idx) => ({
        index: idx + 1,
        sourceId: m.sourceId,
        sourceTitle: m.sourceTitle,
        sourceType: m.sourceType,
        paragraphNumber: m.paragraphNumber,
        excerpt: m.text,
        matchedTerms: m.matchedTerms,
      }));

      // Build grounded response referencing the exact passages
      const summaryLines = matches.map((m, idx) => {
        const firstSentence = m.text.split(/(?<=[.!?])\s+/)[0];
        return `${firstSentence} [CIT:${idx + 1}]`;
      });

      const aiText =
        matches.length > 0
          ? `Based on your ${activeSources.length} active source${activeSources.length === 1 ? "" : "s"}, here is what I found:\n\n${summaryLines.join("\n\n")}`
          : "I could not find a strong match in the currently selected sources. Try checking more sources or rephrasing your question.";

      const aiMsg = {
        id: `msg-a-${Date.now() + 1}`,
        role: "ai",
        text: aiText,
        citations,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setNotebooks((prev) =>
        prev.map((nb) =>
          nb.id === activeNotebook.id
            ? { ...nb, messages: [...nb.messages, aiMsg] }
            : nb,
        ),
      );
      setIsTyping(false);
    }, 550);
  };

  // --- JUMP TO EXACT PASSAGE IN DOCUMENT VIEWER ---
  const jumpToCitation = (cit) => {
    setRightOpen(true);
    setViewerSourceId(cit.sourceId);
    setHighlightedPassage({
      sourceId: cit.sourceId,
      paragraphNumber: cit.paragraphNumber,
      terms: cit.matchedTerms || [],
      excerpt: cit.excerpt,
      index: cit.index,
      sourceTitle: cit.sourceTitle,
    });
    setHoveredCitation(null);
  };

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text.replace(/\[CIT:\d+\]/g, ""));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  // Render message text with inline clickable citation badges + hover popover
  const renderMessageWithCitations = (msg) => {
    const parts = msg.text.split(/(\[CIT:\d+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/^\[CIT:(\d+)\]$/);
      if (match) {
        const citIndex = Number(match[1]);
        const cit = msg.citations?.find((c) => c.index === citIndex);
        if (!cit) return null;
        const isHovered =
          hoveredCitation?.msgId === msg.id &&
          hoveredCitation?.index === citIndex;

        return (
          <span
            key={i}
            className="relative inline-block mx-1 align-baseline"
            onMouseEnter={() =>
              setHoveredCitation({ msgId: msg.id, index: citIndex })
            }
            onMouseLeave={() => setHoveredCitation(null)}
          >
            <button
              onClick={() => jumpToCitation(cit)}
              className="inline-flex items-center justify-center px-1.5 h-5 min-w-[20px] rounded-md text-[11px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-500/40 hover:bg-amber-400 hover:text-zinc-950 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              aria-label={`Jump to citation ${citIndex}`}
            >
              {citIndex}
            </button>

            {/* Base UI-style Popover Preview */}
            {isHovered && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 z-40 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg p-3 text-left pointer-events-none">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {cit.sourceTitle}
                  </span>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 shrink-0">
                    ¶ {cit.paragraphNumber}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-3">
                  {cit.excerpt}
                </p>
                <div className="mt-2 text-[10px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  Click to scroll & highlight in source
                </div>
              </div>
            )}
          </span>
        );
      }
      return (
        <span key={i} className="whitespace-pre-line">
          {part}
        </span>
      );
    });
  };

  // Highlight matched keywords inside the cited paragraph in Document Viewer
  const renderHighlightedParagraph = (text, terms, isCited) => {
    if (!isCited || !terms || terms.length === 0) return text;
    const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, idx) =>
      terms.some((t) => part.toLowerCase().startsWith(t.toLowerCase())) ? (
        <mark
          key={idx}
          className="bg-amber-300/80 dark:bg-amber-400/35 text-zinc-950 dark:text-amber-100 px-0.5 rounded-sm font-medium"
        >
          {part}
        </mark>
      ) : (
        part
      ),
    );
  };

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="flex flex-col h-screen w-full overflow-hidden bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 font-sans antialiased transition-colors">
        {/* ================= TOP HEADER (shadcn / Base UI style) ================= */}
        <header className="h-14 shrink-0 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] z-30">
          <div className="flex items-center gap-3 min-w-0">
            {/* Brand */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 shrink-0 cursor-pointer"
              title="Back to all notebooks"
            >
              <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-semibold text-sm tracking-tight hidden sm:inline">
                SourceMind
              </span>
              
            </button>

            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />

            {/* Notebook Switcher Dropdown */}
            <div className="relative">
              {/* <button
                onClick={() => setSwitcherOpen((o) => !o)}
                className="flex items-center gap-2 h-8 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium transition-colors max-w-[200px] sm:max-w-[260px]"
              >
                <BookOpen className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <span className="truncate">{activeNotebook?.title}</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              </button> */}


              {/* {switcherOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setSwitcherOpen(false)}
                  />
                  <div className="absolute left-0 mt-1.5 w-72 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg z-30 p-1.5">
                    <div className="px-2 py-1.5 text-[11px] font-medium text-zinc-500">
                      Your Notebooks ({notebooks.length})
                    </div>
                    <div className="max-h-60 overflow-y-auto space-y-0.5">
                      {notebooks.map((nb) => (
                        <div
                          key={nb.id}
                          onClick={() => {
                            setActiveNotebookId(nb.id);
                            setViewerSourceId(nb.sources[0]?.id || null);
                            setHighlightedPassage(null);
                            setSwitcherOpen(false);
                          }}
                          className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-md cursor-pointer text-xs transition-colors ${
                            nb.id === activeNotebook.id
                              ? "bg-zinc-100 dark:bg-zinc-900 font-medium text-zinc-900 dark:text-white"
                              : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60 text-zinc-600 dark:text-zinc-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate">{nb.title}</p>
                            <p className="text-[10px] text-zinc-400 truncate">
                              {nb.sources.length} resources • {nb.createdAt}
                            </p>
                          </div>
                          {notebooks.length > 1 && (
                            <button
                              onClick={(e) => handleDeleteNotebook(nb.id, e)}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500"
                              title="Delete notebook"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-zinc-200 dark:border-zinc-800 mt-1.5 pt-1.5">
                      <button
                        onClick={() => {
                          setSwitcherOpen(false);
                          setShowNewNotebookModal(true);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        Create new notebook
                      </button>
                    </div>
                  </div>
                </>
              )} */}

              {activeNotebook?.title}
            </div>

          
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setLeftOpen((o) => !o)}
              className="h-8 w-8 rounded-md flex items-center justify-center border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300 transition-colors"
              title="Toggle Sources Panel"
            >
              {leftOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => setRightOpen((o) => !o)}
              className="h-8 w-8 rounded-md flex items-center justify-center border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300 transition-colors"
              title="Toggle Document Viewer"
            >
              {rightOpen ? (
                <PanelRightClose className="w-4 h-4" />
              ) : (
                <PanelRightOpen className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => setDarkMode((d) => !d)}
              className="h-8 w-8 rounded-md flex items-center justify-center border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300 transition-colors"
              title="Toggle theme"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* ================= 3-COLUMN WORKSPACE ================= */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* ---------- LEFT PANEL: SOURCES / RESOURCES ---------- */}
          <aside
            className={`${
              leftOpen
                ? "w-72 shrink-0 border-r"
                : "w-0 overflow-hidden border-r-0"
            } transition-all duration-200 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] flex flex-col`}
          >
            <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Sources
                </h2>
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300">
                  {activeSources.length}/{activeNotebook?.sources.length || 0}
                </span>
              </div>
              <button
                onClick={() => {
                  setUploadError("");
                  setShowAddSourceModal(true);
                }}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-[11px] font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Resource
              </button>
            </div>

            {activeNotebook?.sources.length > 0 && (
              <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800/70">
                <button
                  onClick={toggleSelectAll}
                  className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {allSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                  Select all for chat context
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {!activeNotebook?.sources.length ? (
                <div className="text-center py-12 px-4">
                  <FileText className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    No resources yet
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Click <strong>Add Resource</strong> to paste text, add a
                    URL, or upload a .txt/.md file.
                  </p>
                </div>
              ) : (
                activeNotebook.sources.map((src) => {
                  const isViewing = viewedSource?.id === src.id && rightOpen;
                  const paraCount = splitWorkspacePassages(src.content).length;
                  return (
                    <div
                      key={src.id}
                      onClick={() => {
                        setViewerSourceId(src.id);
                        setRightOpen(true);
                      }}
                      className={`group flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        isViewing
                          ? "border-zinc-400 dark:border-zinc-600 bg-zinc-100/80 dark:bg-zinc-900"
                          : "border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                      }`}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSource(src.id);
                        }}
                        className="mt-0.5 shrink-0 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                        title={
                          src.selected ? "Exclude from chat" : "Include in chat"
                        }
                      >
                        {src.selected ? (
                          <CheckSquare className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <SourceIcon
                            type={src.type}
                            className="w-3.5 h-3.5 shrink-0"
                          />
                          <p className="text-xs font-medium truncate">
                            {src.title}
                          </p>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-1">
                          {paraCount} paragraphs • {src.dateAdded}
                        </p>
                      </div>

                      <button
                        onClick={(e) => deleteSource(src.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-rose-500 transition-opacity"
                        title="Remove resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* ---------- CENTER PANEL: CHAT WITH NOTEBOOK ---------- */}
          <main className="flex-1 flex flex-col min-w-0 bg-[#fafafa] dark:bg-[#0c0c0e]">
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
              <div className="max-w-2xl mx-auto space-y-5">
                {activeNotebook?.messages.length === 0 ? (
                  <div className="mt-6 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-sm">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 mb-4">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Grounded in {activeSources.length} active source
                      {activeSources.length === 1 ? "" : "s"}
                    </div>
                    <h1 className="text-xl font-semibold tracking-tight">
                      {activeNotebook.title}
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                      {activeNotebook.description} Ask a question below—every
                      answer cites the exact paragraph so you can click a badge
                      like{" "}
                      <span className="inline-flex items-center justify-center px-1.5 h-4 rounded text-[10px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/80">
                        1
                      </span>{" "}
                      to jump straight to that spot in the Document Viewer.
                    </p>

                    {suggestedQuestions.length > 0 && (
                      <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
                        <p className="text-[11px] font-medium text-zinc-500 mb-2.5">
                          Suggested questions
                        </p>
                        <div className="flex flex-col gap-2">
                          {suggestedQuestions.map((q, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleSendMessage(q)}
                              className="text-left text-xs px-3.5 py-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-200 transition-colors flex items-center justify-between gap-2"
                            >
                              <span>{q}</span>
                              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  activeNotebook.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.role === "user" ? (
                        <div className="max-w-[85%] px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm shadow-sm">
                          {msg.text}
                        </div>
                      ) : (
                        <div className="max-w-[95%] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 shadow-sm space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-zinc-500" />
                              <span className="text-xs font-semibold">
                                Notebook Assistant
                              </span>
                              <span className="text-[11px] text-zinc-400">
                                {msg.timestamp}
                              </span>
                            </div>
                            <button
                              onClick={() => copyText(msg.text, msg.id)}
                              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                              title="Copy response"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <div className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                            {renderMessageWithCitations(msg)}
                          </div>

                          {/* Cited Sources Quick Strip */}
                          {msg.citations?.length > 0 && (
                            <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex flex-wrap gap-1.5">
                              {msg.citations.map((cit) => (
                                <button
                                  key={cit.index}
                                  onClick={() => jumpToCitation(cit)}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-400 dark:hover:border-amber-500/60 text-[11px] text-zinc-600 dark:text-zinc-300 transition-colors"
                                >
                                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                                    [{cit.index}]
                                  </span>
                                  <span className="truncate max-w-[140px]">
                                    {cit.sourceTitle}
                                  </span>
                                  <span className="text-zinc-400">
                                    ¶{cit.paragraphNumber}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>

            {/* Chat Input */}
            <div className="shrink-0 p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="max-w-2xl mx-auto flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={activeSources.length === 0}
                  placeholder={
                    activeSources.length > 0
                      ? "Ask a question grounded in your active sources..."
                      : "Add or check at least one source to chat..."
                  }
                  className="flex-1 h-10 px-3.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-sm outline-none focus:ring-2 focus:ring-zinc-400/50 dark:focus:ring-zinc-600/50 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={
                    !inputValue.trim() || isTyping || activeSources.length === 0
                  }
                  className="h-10 px-4 rounded-md bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </main>

          {/* ---------- RIGHT PANEL: DOCUMENT VIEWER & HIGHLIGHTER ---------- */}
          <aside
            className={`${
              rightOpen
                ? "w-80 lg:w-96 shrink-0 border-l"
                : "w-0 overflow-hidden border-l-0"
            } transition-all duration-200 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] flex flex-col`}
          >
            <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-zinc-500 shrink-0" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 truncate">
                  Document Viewer
                </h2>
              </div>
              {highlightedPassage && (
                <button
                  onClick={() => setHighlightedPassage(null)}
                  className="text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline shrink-0"
                >
                  Clear highlight
                </button>
              )}
            </div>

            {viewedSource ? (
              <>
                {/* Source Metadata Header */}
                <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/40">
                  <div className="flex items-center gap-2">
                    <SourceIcon
                      type={viewedSource.type}
                      className="w-4 h-4 shrink-0"
                    />
                    <h3 className="text-xs font-semibold truncate">
                      {viewedSource.title}
                    </h3>
                  </div>
                  {viewedSource.url && (
                    <a
                      href={viewedSource.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline mt-1 truncate max-w-full"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      {viewedSource.url}
                    </a>
                  )}
                  {highlightedPassage &&
                    highlightedPassage.sourceId === viewedSource.id && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-md bg-amber-100/90 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-300/70 dark:border-amber-500/30">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        Showing Citation [{highlightedPassage.index}] •
                        Paragraph ¶{highlightedPassage.paragraphNumber}
                      </div>
                    )}
                </div>

                {/* Indexed Paragraphs */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {viewedPassages.map((p) => {
                    const isCited =
                      highlightedPassage?.sourceId === viewedSource.id &&
                      highlightedPassage?.paragraphNumber === p.paragraphNumber;
                    const refKey = `${viewedSource.id}-p-${p.paragraphNumber}`;

                    return (
                      <div
                        key={refKey}
                        ref={(el) => (passageRefs.current[refKey] = el)}
                        className={`relative p-3.5 rounded-lg border text-xs leading-relaxed transition-all duration-300 ${
                          isCited
                            ? "bg-amber-50 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/70 ring-2 ring-amber-400/30 shadow-sm text-zinc-900 dark:text-zinc-100"
                            : "bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-600 dark:text-zinc-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              isCited
                                ? "bg-amber-400 text-zinc-950"
                                : "bg-zinc-100 dark:bg-zinc-900 text-zinc-500"
                            }`}
                          >
                            ¶ {p.paragraphNumber}
                          </span>
                          {isCited && (
                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              Matched Source Passage
                            </span>
                          )}
                        </div>
                        <p>
                          {renderHighlightedParagraph(
                            p.text,
                            isCited ? highlightedPassage.terms : [],
                            isCited,
                          )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-400">
                <BookOpen className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-xs font-medium text-zinc-500">
                  No document selected
                </p>
                <p className="text-[11px] mt-1">
                  Click any source on the left or a citation badge in chat to
                  inspect it here.
                </p>
              </div>
            )}
          </aside>
        </div>

        {/* ================= MODAL: CREATE NEW NOTEBOOK ================= */}
        {showNewNotebookModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateNotebook}
              className="w-full max-w-md rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl overflow-hidden"
            >
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Create New Notebook</h3>
                <button
                  type="button"
                  onClick={() => setShowNewNotebookModal(false)}
                  className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Notebook Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newNbTitle}
                    onChange={(e) => setNewNbTitle(e.target.value)}
                    placeholder="e.g., Operating Systems Notes"
                    className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm outline-none focus:ring-2 focus:ring-zinc-400/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Description (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={newNbDesc}
                    onChange={(e) => setNewNbDesc(e.target.value)}
                    placeholder="What are you researching in this notebook?"
                    className="w-full px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm outline-none focus:ring-2 focus:ring-zinc-400/50 resize-none"
                  />
                </div>
              </div>
              <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewNotebookModal(false)}
                  className="h-9 px-3.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200"
                >
                  Create Notebook
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= MODAL: ADD RESOURCE ================= */}
        {showAddSourceModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl overflow-hidden">
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Add Resource to "{activeNotebook?.title}"
                </h3>
                <button
                  onClick={() => setShowAddSourceModal(false)}
                  className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs */}
              <div className="px-4 pt-3">
                <div className="grid grid-cols-3 p-1 rounded-md bg-zinc-100 dark:bg-zinc-900 gap-1">
                  {[
                    { id: "paste", label: "Paste Text", icon: AlignLeft },
                    { id: "url", label: "Website URL", icon: Link2 },
                    { id: "file", label: "Upload .txt/.md", icon: Upload },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setAddSourceTab(tab.id);
                        setUploadError("");
                      }}
                      className={`flex items-center justify-center gap-1.5 h-8 rounded text-xs font-medium transition-colors ${
                        addSourceTab === tab.id
                          ? "bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      <tab.icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddSource} className="p-4 space-y-3">
                {uploadError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-md bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {uploadError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1">
                    Resource Title
                  </label>
                  <input
                    type="text"
                    value={newSrcTitle}
                    onChange={(e) => setNewSrcTitle(e.target.value)}
                    placeholder="e.g., Chapter 4 Notes"
                    className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm outline-none focus:ring-2 focus:ring-zinc-400/50"
                  />
                </div>

                {addSourceTab === "url" && (
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Article URL
                    </label>
                    <input
                      type="url"
                      required
                      value={newSrcUrl}
                      onChange={(e) => setNewSrcUrl(e.target.value)}
                      placeholder="https://example.com/article"
                      className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm outline-none focus:ring-2 focus:ring-zinc-400/50"
                    />
                  </div>
                )}

                {addSourceTab === "file" && (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,.md"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-6 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors flex flex-col items-center gap-1.5"
                    >
                      <Upload className="w-5 h-5 text-zinc-500" />
                      <span className="text-xs font-medium">
                        {newSrcTitle
                          ? `Loaded: ${newSrcTitle}`
                          : "Click to choose a .txt or .md file"}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Parsed locally with FileReader — ready for citations
                      </span>
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1">
                    {addSourceTab === "url"
                      ? "Article Text (optional)"
                      : "Content (separate paragraphs with a blank line)"}
                  </label>
                  <textarea
                    rows={5}
                    value={newSrcContent}
                    onChange={(e) => setNewSrcContent(e.target.value)}
                    placeholder="Paste your document text here..."
                    className="w-full px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm outline-none focus:ring-2 focus:ring-zinc-400/50 resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSourceModal(false)}
                    className="h-9 px-3.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200"
                  >
                    Add Resource
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
