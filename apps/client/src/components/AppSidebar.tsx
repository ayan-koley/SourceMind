
// src/components/AppSidebar.tsx

import {
  Sparkles,
  Plus,
  BookOpen,
  Clock3,
  Star,
  Share2,
  ChevronDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { NotebookView } from "@/data/mockData";

import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
} from "@/components/ui/sidebar";

const workspaceItems = [
  {
    title: "All notebooks",
    view: "all" as const,
    icon: BookOpen,
  },
  {
    title: "Recent",
    view: "recent" as const,
    icon: Clock3,
  },
  {
    title: "Favorites",
    view: "favorites" as const,
    icon: Star,
  },
  {
    title: "Shared with me",
    view: "shared" as const,
    icon: Share2,
  },
];

interface AppSidebarProps {
  activeView: NotebookView
  notebookCount: number
  onViewChange: (view: NotebookView) => void
  onCreateNotebook: () => void
}

export function AppSidebar({
  activeView,
  notebookCount,
  onViewChange,
  onCreateNotebook,
}: AppSidebarProps) {
  return (
    <Sidebar
      collapsible="offcanvas"
      className="border-r border-[#353535]"
    >
      <SidebarHeader className="px-4 pt-5 pb-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-[#D9AD50] text-[#202123]">
              <Sparkles className="size-[17px]" strokeWidth={2.2} />
            </div>
            <span className="text-[17px] font-semibold tracking-tight text-white">
              SourceMind
            </span>
          </div>
        </div>

        <Button
          onClick={onCreateNotebook}
          className="mt-6 h-10 w-full justify-start gap-2 bg-[#D9AD50] text-[#202123] hover:bg-[#E7BD66]"
        >
          <Plus className="size-4 shrink-0" />
          <span>New notebook</span>
        </Button>
      </SidebarHeader>

      <SidebarContent className="px-3 pt-5">
        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-2 text-[11px] font-medium text-[#92938F]">
            Your workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {workspaceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    isActive={activeView === item.view}
                    onClick={() => onViewChange(item.view)}
                    tooltip={item.title}
                    className="h-10 gap-3 px-3 text-[13px] text-[#B6B7B3] hover:bg-[#2B2D2B] hover:text-white data-[active=true]:bg-[#3C382D] data-[active=true]:text-[#F3D28A]"
                  >
                    <item.icon className="size-[17px] shrink-0" />
                    <span>{item.title}</span>
                    {item.view === "all" && (
                      <SidebarMenuBadge className="text-[10px] text-[#858681]">
                        {String(notebookCount).padStart(2, "0")}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mx-2 my-5 border-t border-[#383A37]" />
        <div className="mx-2 rounded-xl border border-[#393B37] bg-[#262825] p-3.5">
          <div className="flex items-center gap-2 text-[#E4C16C]">
            <Sparkles className="size-4" />
            <span className="text-xs font-medium">A little more room</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#A9AAA5]">
            Bring your sources together and find the thread between them.
          </p>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t border-[#383838]/70 p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-12 gap-3 px-2 text-white hover:bg-[#303030]"
              tooltip="Ayan Koley"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#493C27] text-xs font-semibold text-[#D9AD50]">
                AK
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                <span className="text-xs font-semibold">
                  Ayan Koley
                </span>
                <span className="text-[10px] text-[#929292]">
                  Personal workspace
                </span>
              </div>
              <ChevronDown className="size-4 text-[#929292] group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
