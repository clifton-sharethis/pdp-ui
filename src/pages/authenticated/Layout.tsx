import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router";
import { Toaster } from "sonner";
import { twMerge } from "tailwind-merge";

import Sidebar from "@/components/Sidebar";
import { getNextAuthStep, useAuth } from "@/contexts/Auth";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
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
    queryFn: () => API.getSelf(),
  });
  const { logout } = useAuth();
  const { setUser } = useUserStore();
  const { data: orgData, isLoading: isOrgLoading } = useCurrentOrganization();
  const { mode } = useSidebarStore();
  const isDynamic = mode === "dynamic";

  const { data: apaToken } = useQuery({
    queryKey: ["apa_token"],
    queryFn: () => API.getSelf(),
  });

  useEffect(() => {
    if (!apaToken) return;
    if (apaToken === null) {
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
  }, [apaToken, data, setUser, navigate]);

  useEffect(() => {
    if (data) {
      setUser(data);
    }
  }, [data, setUser]);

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
          className={twMerge(
            "flex-1 h-full overflow-auto z-10",
            isDynamic && "md:pl-[60px]"
          )}
        >
          <Outlet />
        </main>
      </div>
    </>
  );
}
