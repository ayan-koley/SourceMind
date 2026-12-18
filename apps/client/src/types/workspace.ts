export type SourceType = "text" | "url" | "file"

export interface NotebookSource {
  id: string
  title: string
  type: SourceType
  dateAdded: string
  selected: boolean
  content: string
  url?: string
}

export interface NotebookCitation {
  index: number
  sourceId: string
  sourceTitle: string
  sourceType: SourceType
  paragraphNumber: number
  excerpt: string
  matchedTerms: string[]
}

export interface NotebookMessage {
  id: string
  role: "user" | "ai"
  text: string
  timestamp: string
  citations?: NotebookCitation[]
}

export interface WorkspaceNotebook {
  id: string
  title: string
  description: string
  createdAt: string
  sources: NotebookSource[]
  messages: NotebookMessage[]
}
