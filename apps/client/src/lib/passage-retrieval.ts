import type { NotebookSource } from "@/types/workspace"

export interface Passage {
  paragraphNumber: number
  text: string
}

export interface RetrievedPassage extends Passage {
  sourceId: string
  sourceTitle: string
  sourceType: NotebookSource["type"]
  score: number
  matchedTerms: string[]
}

const STOP_WORDS = new Set([
  "the", "is", "at", "which", "on", "a", "an", "and", "or", "for", "to", "in", "of",
  "with", "by", "as", "are", "be", "this", "that", "it", "from", "how", "what", "why",
  "when", "where", "does", "do", "can", "could", "about", "tell", "me", "explain", "your",
])

export function splitIntoPassages(content: string): Passage[] {
  return content
    .split(/\n\s*\n+/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => ({ paragraphNumber: index + 1, text }))
}

export function retrieveRelevantPassages(query: string, activeSources: NotebookSource[]): RetrievedPassage[] {
  const queryTerms = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))

  const candidates: RetrievedPassage[] = []

  activeSources.forEach((source) => {
    splitIntoPassages(source.content).forEach((passage) => {
      const lowerText = passage.text.toLowerCase()
      let score = 0
      const matchedTerms: string[] = []

      queryTerms.forEach((term) => {
        const regex = new RegExp(`\\b${term}`, "g")
        const matches = lowerText.match(regex)
        if (matches) {
          score += matches.length * (term.length > 5 ? 2 : 1)
          if (!matchedTerms.includes(term)) matchedTerms.push(term)
        }
      })

      if (queryTerms.length === 0) score = 1

      candidates.push({
        ...passage,
        sourceId: source.id,
        sourceTitle: source.title,
        sourceType: source.type,
        score,
        matchedTerms,
      })
    })
  })

  candidates.sort((a, b) => b.score - a.score)
  const bestMatches = candidates.filter((candidate) => candidate.score > 0).slice(0, 3)
  return bestMatches.length > 0 ? bestMatches : candidates.slice(0, 2)
}
