export type NotebookView = "all" | "recent" | "favorites" | "shared"

export interface NotebookSource {
  id: string
  title: string
  kind: "PDF" | "Web page" | "Video"
}

export interface Notebook {
  id: string
  title: string
  description: string
  category: string
  updatedAt: string
  sourceCount: number
  favorite: boolean
  shared: boolean
  accent: "blue" | "green" | "violet" | "amber"
  sources: NotebookSource[]
}

export const notebooks: Notebook[] = [
  {
    id: "climate-cities",
    title: "Climate-ready cities",
    description: "How urban design can help communities adapt to a changing climate.",
    category: "Urban futures",
    updatedAt: "Edited 18 minutes ago",
    sourceCount: 12,
    favorite: true,
    shared: true,
    accent: "green",
    sources: [
      { id: "c1", title: "Urban heat and public health", kind: "PDF" },
      { id: "c2", title: "The sponge city approach", kind: "Web page" },
      { id: "c3", title: "Resilient streets, Copenhagen", kind: "Video" },
    ],
  },
  {
    id: "language-models",
    title: "How language models reason",
    description: "A reading list on inference-time compute, memory, and evaluation.",
    category: "AI research",
    updatedAt: "Edited yesterday",
    sourceCount: 8,
    favorite: false,
    shared: false,
    accent: "violet",
    sources: [
      { id: "l1", title: "Scaling test-time compute", kind: "PDF" },
      { id: "l2", title: "A survey of reasoning models", kind: "Web page" },
      { id: "l3", title: "Evaluating long-form reasoning", kind: "PDF" },
    ],
  },
  {
    id: "quiet-mornings",
    title: "The science of a slower morning",
    description: "Sleep, attention, and the small rituals that make room for focus.",
    category: "Personal notes",
    updatedAt: "Edited 3 days ago",
    sourceCount: 6,
    favorite: true,
    shared: false,
    accent: "amber",
    sources: [
      { id: "q1", title: "Circadian rhythm and light", kind: "PDF" },
      { id: "q2", title: "Designing a morning routine", kind: "Web page" },
      { id: "q3", title: "Sleep and cognitive performance", kind: "PDF" },
    ],
  },
  {
    id: "independent-publishing",
    title: "Independent publishing",
    description: "Notes on small presses, sustainable models, and finding readers.",
    category: "Creative work",
    updatedAt: "Edited 1 week ago",
    sourceCount: 10,
    favorite: false,
    shared: true,
    accent: "blue",
    sources: [
      { id: "i1", title: "The future of small presses", kind: "Web page" },
      { id: "i2", title: "Reader-supported publishing", kind: "PDF" },
      { id: "i3", title: "Building a literary community", kind: "Video" },
    ],
  },
]
