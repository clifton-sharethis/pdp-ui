import { useQuery } from "@tanstack/react-query";
import cookies from "js-cookie";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Navigate, Outlet, useNavigate } from "react-router";
import { Toaster } from "sonner";

import Sidebar from "@/components/Sidebar";
import { getNextAuthStep, useAuth } from "@/contexts/Auth";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { User } from "@/models/User";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

export function AuthenticatedLayout() {
  const navigate = useNavigate();
  const {
    data,
    isLoading: isUserLoading,
    isError: isUserError,
  } = useQuery({
    queryKey: ["user"],
    queryFn: API.getSelf,
  });
  const { logout } = useAuth();
  const { setUser } = useUserStore();
  const { data: orgData, isLoading: isOrgLoading } = useCurrentOrganization();
  const { mode, isOpen, isMobile } = useSidebarStore();
  const isDynamic = mode === "dynamic";

  useEffect(() => {
    const token = cookies.get("apa_token");
    if (!token) {
      navigate("/login");
      return;
    }

    async function redirectToAuth(user: User) {
      const authStep = await getNextAuthStep(user);
      const isOnAuth = authStep !== "/conversations";

      if (isOnAuth) {
        navigate(authStep);
        return;
      }
    }

    if (data) {
      setUser(data);
      redirectToAuth(data);
    }
  }, [data, setUser, navigate]);

  useEffect(() => {
    if (data) {
      setUser(data);
    }
  }, [data, setUser]);

  // Render-time guard: if there's no token, redirect before rendering any
  // authenticated content. useEffect runs *after* the render, so without this,
  // stale React Query cache causes a flash of the home page while the background
  // refetch is in flight returning 401.
  if (!cookies.get("apa_token")) {
    return <Navigate to="/login" replace />;
  }

  if (isUserLoading || isOrgLoading) {
    return (
      <div className="w-full h-full">
        <div className="grid place-items-center w-full h-full">
          <Loader2 size={48} className="animate-spin text-royal" />
        </div>
      </div>
    );
  }

  if (isUserError) {
    return (
      <div className="grid align-center pt-24 lg:pt-32 w-full h-full">
        <div className="flex flex-col items-center">
          <h2 className="text-5xl sm:text-7xl lg:text-9xl font-bold gradient-text drop-shadow mb-8">
            Oops!
          </h2>
          <p className="text-p">
            Something went wrong, please contact support.{" "}
            <button
              className="text-p text-royal sb hover:underline"
              onClick={logout}
            >
              Back to login
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toaster
        className="toast group"
        closeButton={true}
        toastOptions={{
          duration: 10000,
          classNames: {
            success: "border-2 border-royal-light",
            error: "border-2 border-red-500",
            closeButton:
              "group-[.toast]:bg-white border-2 border-[inherit] hover:!border-[inherit]",
          },
        }}
        icons={{
          success: <CheckCircle size={20} className="text-royal-light mr-2" />,
          error: <AlertCircle size={20} className="text-red-500 mr-2" />,
        }}
      />
      <div className="relative flex h-full w-full">
        <Sidebar logoSrc={orgData?.logo} />
        <main
          className={cn("flex min-h-0 flex-1 flex-col overflow-auto z-10 h-full", {
            "transition-all duration-200 ease-linear": isDynamic && !isMobile,
            "ml-[280px] w-[calc(100%-280px)]": isDynamic && !isMobile && isOpen,
            "ml-[60px] w-[calc(100%-60px)]": isDynamic && !isMobile && !isOpen,
            "w-full": isMobile,
          })}
        >
          <Outlet />
        </main>
      </div>
    </>
  );
}
