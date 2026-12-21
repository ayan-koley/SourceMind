import { BookOpen, FileText, Globe2, Star, Video } from "lucide-react"
import { Navigate, useNavigate } from 'react-router'

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { Notebook } from "@/data/mockData"

const accents: Record<Notebook["accent"], { bar: string; icon: string; wash: string }> = {
  blue: { bar: "bg-[#7895A8]", icon: "text-[#58778B]", wash: "bg-[#EAF0F3]" },
  green: { bar: "bg-[#75947F]", icon: "text-[#587662]", wash: "bg-[#EAF0EA]" },
  violet: { bar: "bg-[#9183A9]", icon: "text-[#75668E]", wash: "bg-[#F0EDF4]" },
  amber: { bar: "bg-[#C39B4D]", icon: "text-[#96752F]", wash: "bg-[#F5F0E3]" },
}

interface NotebookCardProps {
  notebook: Notebook
  layout: "grid" | "list"
  onOpen: () => void
}

export function NotebookCard({
  notebook,
  layout,
  onOpen,
}: NotebookCardProps) {

  let navigate = useNavigate();

  const accent = accents[notebook.accent]
  const sourceCountLabel = `${notebook.sourceCount} ${notebook.sourceCount === 1 ? "source" : "sources"}`

  return (
    <Card
      className={`group overflow-hidden rounded-2xl border-[#E3E8E4] bg-white shadow-none transition-colors hover:border-[#CCD5CF] cursor-pointer ${
        layout === "list" ? "sm:flex sm:items-stretch" : ""
      }` }
      onClick={() => navigate(`/notebook/${notebook.id}`)}
    >
      <div className={`h-1 w-full ${accent.bar} ${layout === "list" ? "sm:h-auto sm:w-1" : ""}`} />
      <CardContent className={`p-4 sm:p-[18px] ${layout === "list" ? "sm:flex sm:flex-1 sm:items-center sm:gap-5" : ""}`}>
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${accent.wash} ${accent.icon}`}>
            <BookOpen className="size-[18px]" strokeWidth={1.8} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={onOpen}
                className="min-w-0 text-left focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8903D]"
              >
                <h3 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-[#303733] group-hover:text-[#1F2521]">
                  {notebook.title}
                </h3>
              </button>
            </div>
            {/* <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-[#77807A]">
              {notebook.description}
            </p> */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {/* <Badge variant="outline" className="h-5 border-[#E4E8E5] px-2 text-[10px] font-medium text-[#78817B]">
                {notebook.category}
              </Badge> */}
              {/* {notebook.shared && (
                <Badge variant="outline" className="h-5 border-[#E4E8E5] px-2 text-[10px] font-medium text-[#78817B]">
                  Shared
                </Badge>
              )} */}
            </div>
          </div>
        </div>

        <div className={`mt-4 border-t border-[#EEF0EE] pt-3 ${layout === "list" ? "sm:mt-0 sm:w-[250px] sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0" : ""}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs text-[#737D76]">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#F0F2F0] text-[#727C75]">
                <BookOpen className="size-3.5" />
              </span>
              <span className="font-medium">{sourceCountLabel}</span>
              {notebook.sources.length > 0 && (
                <>
                  <span className="text-[#C4CAC6]">/</span>
                  <span className="flex min-w-0 items-center gap-1.5 truncate text-[#8B938E]">
                    {notebook.sources[0].kind === "PDF" ? (
                      <FileText className="size-3.5 shrink-0" />
                    ) : notebook.sources[0].kind === "Video" ? (
                      <Video className="size-3.5 shrink-0" />
                    ) : (
                      <Globe2 className="size-3.5 shrink-0" />
                    )}
                    <span className="truncate">{notebook.sources[0].title}</span>
                  </span>
                </>
              )}
            </div>
            <span className="shrink-0 text-[11px] text-[#989F9A]">
              {notebook.updatedAt.replace("Edited ", "")}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
