import { type ReactNode, useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router";
import { authClient } from "@/lib/auth-client";

type LayoutProps = {
  children: ReactNode;
  isAuthenticateRequired?: boolean;
};

const Layout = ({ children, isAuthenticateRequired = true }: LayoutProps) => {
  const { data: session, isPending } = authClient.useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (isPending) return;

    if (isAuthenticateRequired && !session) {
      navigate("/sign-in", { replace: true });
    }

    if (!isAuthenticateRequired && session) {
      navigate("/notebooks", { replace: true });
    }
  }, [isPending, session, isAuthenticateRequired, navigate]);

  if (isPending) {
    return <div>Loading...</div>;
  }

  if (isAuthenticateRequired && !session) {
    return null;
  }

  if (!isAuthenticateRequired && session) {
    return null;
  }

  return (
    <div>
      <Toaster position="top-right" reverseOrder={false} />
      {children}
    </div>
  );
};

export default Layout;
