import { useQuery } from "@tanstack/react-query";
import cookies from "js-cookie";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Navigate, Outlet } from "react-router";
import { Toaster } from "sonner";

import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/contexts/Auth";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

export function AuthenticatedLayout() {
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
  const {
    data: pendingInvitations,
    isLoading: isInvitationsLoading,
  } = useQuery({
    queryKey: ["pending-invitations"],
    queryFn: API.getPendingInvitations,
    enabled: !!data,
  });
  const { mode, isOpen, isMobile } = useSidebarStore();
  const isDynamic = mode === "dynamic";

  useEffect(() => {
    if (data) {
      setUser(data);
    }
  }, [data, setUser]);

  // Render-time guards: useEffect runs *after* the first paint, so any
  // navigation done there briefly flashes the protected page. These guards
  // redirect synchronously before <Outlet /> mounts.
  if (!cookies.get("apa_token")) {
    return <Navigate to="/login" replace />;
  }

  if (data && !data.name) {
    return <Navigate to="/register/info" replace />;
  }

  if (data && !data.currentOrganization?._id) {
    return <Navigate to="/not-authorized" replace />;
  }

  if (data && pendingInvitations && pendingInvitations.length > 0) {
    return <Navigate to="/pending-invitations" replace />;
  }

  if (isUserLoading || isOrgLoading || (!!data && isInvitationsLoading)) {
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
