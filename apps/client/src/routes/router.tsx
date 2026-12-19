import { createBrowserRouter } from "react-router";
import App from "../App";
import Dashboard from "@/pages/Dashboard";
import NotebookWorkspace from "@/pages/NotebookWorkspace";
import Layout from "@/components/AuthLayout/Layout";
import SignupPage from "@/pages/signup/SignupPage";
import LoginPage from "@/pages/login/LoginPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        path: "sign-up",
        element: (
          <Layout isAuthenticateRequired={false}>
            <SignupPage />
          </Layout>
        ),
      },
      {
        path: "sign-in",
        element: (
          <Layout isAuthenticateRequired={false}>
            <LoginPage />
          </Layout>
        ),
      },
      {
        path: "notebooks",
        element: (
          <Layout isAuthenticateRequired={true}>
            <Dashboard />
          </Layout>
        ),
      },
      {
        path: "/notebooks/:id",
        element: (
          <Layout isAuthenticateRequired={true}>
            <NotebookWorkspace />
          </Layout>
        ),
      }
    ]
  },
  
]);