import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronsUpDown, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { API } from "@/lib/services/api";
import { getUserToken } from "@/lib/services/request";
import { Organization } from "@/models/Organization";
import { User } from "@/models/User";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

import { ClickCard, ClickCardTrigger, ClickCardContent } from "../ClickCard";

interface SidebarOrganizationProps {
  logoSrc: string;
  isOpen: boolean;
}

const CardSeparator = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={twMerge("-mx-1 my-1 h-px bg-muted", className)} {...props} />
);

const SidebarOrganization = ({ logoSrc, isOpen }: SidebarOrganizationProps) => {
  const [isCardOpen, setIsCardOpen] = useState(false);
  const queryClient = useQueryClient();
  const { _id: userId, name: userName, setUser } = useUserStore();
  const { closeSidebar, isMobile } = useSidebarStore();
  const { data } = useCurrentOrganization();
  const currentOrganization = data?.organization;

  useEffect(() => {
    if (!isOpen) {
      setIsCardOpen(false);
    }
  }, [isOpen]);

  const { data: organizations } = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    staleTime: 5 * 60 * 1000,
    select: (data) => data.items || [],
  });

  const updateUser = useMutation({
    mutationKey: ["user", userId],
    mutationFn: async (changes: Partial<User>) => {
      const updatedUser = await API.updateUserById(userId, changes);
      await getUserToken();
      return updatedUser;
    },
    onSuccess: async (data) => {
      // After successful update, refetch critical queries
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["organizations"] }),
        queryClient.invalidateQueries({ queryKey: ["user"] }),
        queryClient.invalidateQueries({ queryKey: ["recentConversations"] }),
      ]);

      setUser(data);
      setIsCardOpen(false);
      closeSidebar();

      const newOrgId = data.currentOrganization?._id;
      const newOrgName = organizations?.find(
        (org) => org._id === newOrgId
      )?.name; // organizations endpoint is the source of truth regarding name

      toast.success(`Current organization switched to`, {
        description: newOrgName || newOrgId,
      });
    },
    onError: () => {
      toast.error("Failed to switch organization");
    },
  });

  const handleOrganizationSwitch = async (org: Organization) => {
    if (org._id === currentOrganization?._id) return;

    // First invalidate all queries to ensure fresh data
    queryClient.invalidateQueries();

    // Then update the user with new organization
    updateUser.mutate({
      currentOrganization: org as unknown as User["currentOrganization"],
    });
  };

  const hasMultipleOrgs = organizations && organizations.length > 1;

  const buttonClasses = twMerge(
    "text-sm flex items-center p-1 rounded-md w-full rounded-lg",
    "text-left justify-start",
    hasMultipleOrgs && "hover:bg-neutral-500 hover:text-neutral-100",
    "overflow-hidden whitespace-nowrap outline-none ring-royal-100 focus-visible:ring-2",
    "data-[state=closed]:justify-center",
    "transition-all duration-200",
    !isOpen && "px-0"
  );

  const formatOrgName = (name: string) => {
    return name === "Free Trial Org" ? "Predactiv (free trial)" : name;
  };

  const organizationButton = (
    <button
      className={buttonClasses}
      data-state={isOpen ? "open" : "closed"}
      type="button"
    >
      <div className="flex items-center gap-3 w-full">
        <div
          className={twMerge(
            "h-[44px] w-[44px] relative flex-shrink-0 bg-white rounded border border-transparent",
            !isOpen && "overflow-hidden rounded-lg",
            isOpen && "overflow-hidden"
          )}
        >
          <img
            crossOrigin="anonymous"
            src={logoSrc}
            alt="Logo"
            className="object-contain object-center"
            data-company-logo
            loading="eager"
          />
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15, ease: "easeInOut" }}
              className="flex-1 min-w-0 flex items-center justify-between"
            >
              <div className="flex-1 min-w-0">
                <div className="text-base font-medium truncate">
                  {currentOrganization?.name
                    ? formatOrgName(currentOrganization.name)
                    : "Select Organization"}
                </div>
                <div className="text-xs text-neutral-200 group-hover:text-neutral-100 truncate">
                  {userName || "Unknown User"}
                </div>
              </div>
              {hasMultipleOrgs && (
                <ChevronsUpDown size={20} className="flex-shrink-0 ml-2" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </button>
  );

  if (!hasMultipleOrgs) {
    return organizationButton;
  }

  return (
    <ClickCard open={isCardOpen} onOpenChange={setIsCardOpen}>
      <ClickCardTrigger asChild>{organizationButton}</ClickCardTrigger>
      <ClickCardContent
        side={isMobile ? "bottom" : "right"}
        align={isMobile ? "start" : "start"}
        sideOffset={isMobile ? 4 : 12}
        ghostOffset={16}
        className="w-[280px]"
      >
        <div className="space-y-2">
          <div className="px-2 pb-0.5 pt-2 text-sm font-semibold">
            Switch Organization
          </div>
          <CardSeparator />
          <div className="space-y-1">
            {organizations.map((org) => (
              <button
                key={org._id}
                onClick={() => handleOrganizationSwitch(org)}
                className={twMerge(
                  "relative flex w-full select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none transition-colors cursor-pointer",
                  "hover:bg-neutral-500 hover:text-neutral-100",
                  org._id === currentOrganization?._id &&
                    "bg-neutral-500 text-neutral-100"
                )}
                disabled={
                  updateUser.isPending &&
                  updateUser.variables?.currentOrganization?._id === org._id
                }
              >
                <span className="truncate">{formatOrgName(org.name)}</span>
                {updateUser.isPending &&
                  updateUser.variables?.currentOrganization?._id ===
                    org._id && (
                    <Loader2 size={16} className="animate-spin ml-2" />
                  )}
              </button>
            ))}
          </div>
        </div>
      </ClickCardContent>
    </ClickCard>
  );
};

export default SidebarOrganization;
