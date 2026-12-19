// import { useEffect, useState } from "react"

// import { Dashboard } from "@/pages/Dashboard"
// import NotebookWorkspace from "@/pages/NotebookWorkspace"

// function getNotebookIdFromPath(pathname: string) {
//   const match = pathname.match(/^\/notebooks\/([^/]+)\/?$/)
//   return match ? decodeURIComponent(match[1]) : null
// }

// export default function App() {
//   const [pathname, setPathname] = useState(window.location.pathname)

//   useEffect(() => {
//     const handlePopState = () => setPathname(window.location.pathname)
//     window.addEventListener("popstate", handlePopState)
//     return () => window.removeEventListener("popstate", handlePopState)
//   }, [])

//   const navigate = (path: string) => {
//     window.history.pushState({}, "", path)
//     setPathname(path)
//   }

//   const notebookId = getNotebookIdFromPath(pathname)

//   if (notebookId) {
//     return (
//       <NotebookWorkspace
//         notebookId={notebookId}
//         onBackToLibrary={() => navigate("/")}
//       />
//     )
//   }

//   return <Dashboard onOpenNotebook={(id) => navigate(`/notebooks/${encodeURIComponent(id)}`)} />
// }

// import { Routes, Route } from "react-router";
// import Dashboard from "./pages/Dashboard";
// import Notebook from "./pages/NotebookWorkspace";

// function App() {
//   return (
//     <Routes>
//       <Route path="/" element={<Dashboard />} />
//       <Route path="/notebook/:id" element={<Notebook />} />
//     </Routes>
//   );
// }

// export default App;

import React from 'react'
import { Outlet } from 'react-router';

const App = () => {
  return (
    <main className="flex-1 md:p-6">
      <Outlet />
    </main>
  );
}

export default App