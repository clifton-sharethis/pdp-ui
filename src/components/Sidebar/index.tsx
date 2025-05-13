import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Crown,
  Database,
  LandPlot,
  LogOut,
  PlusCircle,
  Settings,
  X,
  CircleHelp,
  UserRoundSearch,
  Plus,
  Ellipsis,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { useAuth } from "@/contexts/Auth";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useOrganizationFeatureFlags, {
  FeatureFlags,
} from "@/hooks/useOrganizationFeatureFlags";
import useRecentConversations from "@/hooks/useRecentConversations";
import useWindowSize from "@/hooks/useWindowSize";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";
import { ROLE_ADMIN } from "@/models/Organization";
import NewDatasetModal from "@/pages/authenticated/NewDatasetModal";
import {
  getDatasetsQueryKey,
  useDatasetsListQuery,
  getDatasetsSearchQueryKey,
} from "@/queries/dataset";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

import CollapsibleSidebarItem from "./CollapsibleSidebarItem";
import SidebarButton from "./SidebarButton";
import { SidebarGroup, SidebarGroupContent } from "./SidebarGroup";
import SidebarOrganization from "./SidebarOrganization";
import IconButton from "../IconButton";
import SidebarItem, { SidebarItemProps } from "./SidebarItem";
import { ClickCard, ClickCardContent, ClickCardTrigger } from "../ClickCard";
import Button from "../ui/ShadcnButton";

const settingsConfig = [
  {
    title: "Account",
    href: "/user",
  },
  {
    title: "Data Sources",
    href: "/data-source",
    icon: <Database />,
    checkPermissions: (featureFlags: FeatureFlags) =>
      featureFlags.data_source_config,
  },
  {
    title: "Destinations",
    href: "/destination",
    icon: <LandPlot />,
    checkPermissions: (featureFlags: FeatureFlags) =>
      featureFlags.audience_delivery_destination,
  },
  {
    title: "Organizations",
    href: "/organization",
    checkPermissions: (featureFlags: FeatureFlags) =>
      featureFlags.show_my_organization,
  },
];

const Sidebar = ({ logoSrc = "" }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const mouseInside = useRef(false);

  const { currentOrganization } = useUserStore();
  const { data: tokenData, logout } = useAuth();
  const {
    mode,
    isOpen,
    openSidebar,
    closeSidebar,
    isMobile,
    setIsMobile,
    autoExpandLocked,
  } = useSidebarStore();

  const { data: recentConversations, isLoading: isRecentLoading } =
    useRecentConversations();
  const { query: datasetsListQuery } = useDatasetsListQuery();

  const deleteDatasetMutation = useMutation({
    mutationFn: (datasetId: string) => API.deleteDataset(datasetId),
    onError: () => {
      toast.error("Failed to delete dataset, please try again.");
    },
    onSuccess: () => {
      toast.success("Dataset deleted successfully");
      queryClient.invalidateQueries({
        queryKey: getDatasetsQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getDatasetsSearchQueryKey(),
      });
      navigate("/datasets");
    },
  });

  const [settingsOpen, setSettingsOpen] = useState(
    !!settingsConfig.find((setting) => setting.href === location.pathname)
  );
  const [isCreateLoading, setIsCreateLoading] = useState(false);
  const [datasetPopoverOpenId, setDatasetPopoverOpenId] = useState<
    string | null
  >(null);
  const [newDatasetModalOpen, setNewDatasetModalOpen] = useState(false);

  //TODO: make it cleaner
  const [sidebarGroupOpen, setSidebarGroupOpen] = useState<
    "datasets" | "conversations" | null
  >(
    location.pathname.startsWith("/datasets")
      ? "datasets"
      : location.pathname.startsWith("/conversations") ||
          location.pathname.startsWith("/conversations") ||
          location.pathname === "/"
        ? "conversations"
        : null
  );

  const confirm = useConfirmDialog();
  const featureFlags = useOrganizationFeatureFlags();
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    tokenData?.current_organization?._id
  );

  const windowSize = useWindowSize();

  useEffect(() => {
    const newIsMobile = windowSize.width < 768;
    setIsMobile(newIsMobile);
  }, [windowSize.width, setIsMobile]);

  const isDynamic = mode === "dynamic";

  const maybeClose = () => {
    if (isMobile) {
      closeSidebar();
    }
  };

  const preventIfLocked = (e: React.MouseEvent) => {
    if (autoExpandLocked) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleCreateNewAudience = async () => {
    setIsCreateLoading(true);

    let dataSource = null;

    if (tokenData?.current_organization?.default_data_source) {
      dataSource = tokenData?.current_organization?.default_data_source;
    } else {
      dataSource = orgDataSources?.[0];
    }

    const conversation = await API.createConversation({
      dataSource,
    }).finally(() => {
      setIsCreateLoading(false);
    });

    navigate(`/conversations/${conversation._id}/assistant`);
    maybeClose();
  };

  const handleMouseEnter = () => {
    mouseInside.current = true;

    if (isDynamic && !isMobile && !autoExpandLocked) {
      openSidebar();
    }
  };

  const handleMouseLeave = () => {
    mouseInside.current = false;

    if (isDynamic && !isMobile) {
      closeSidebar();
    }
  };

  useEffect(() => {
    if (
      isDynamic &&
      !isMobile &&
      mouseInside.current === true &&
      !autoExpandLocked
    ) {
      openSidebar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoExpandLocked]);

  function handleDeleteDataset(datasetId: string) {
    return deleteDatasetMutation.mutate(datasetId);
  }

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const sidebarClasses = {
    mobile: {
      base: "fixed top-0 left-0 h-full z-20 w-[280px] transform transition-transform duration-200 ease-in-out",
      open: "translate-x-0",
      closed: "-translate-x-full",
    },
    dynamic: {
      base: "fixed top-0 left-0 h-full z-20 transition-[width] duration-200 ease-linear max-w-[300px]",
      open: "w-[280px]",
      closed: "w-[60px]",
    },
    flow: {
      base: "relative h-svh transition-[width] duration-200 ease-linear max-w-[300px]",
      open: "w-[280px]",
      closed: "w-[280px]",
    },
  };

  const classes = isMobile ? sidebarClasses.mobile : sidebarClasses[mode];
  const sidebarClassName = twMerge(
    classes.base,
    isOpen ? classes.open : classes.closed,
    "grid grid-rows-[auto_1fr_auto] bg-white text-neutral-100 border-r overflow-hidden"
  );

  console.log({ sidebarGroupOpen });

  return (
    <aside
      className={sidebarClassName}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-cy="sidebar"
    >
      <div className="flex flex-row items-center pt-4 p-2 w-full min-w-0 overflow-hidden">
        <SidebarOrganization logoSrc={logoSrc} isOpen={isOpen} />
        {isMobile && isOpen && (
          <IconButton
            onClick={closeSidebar}
            className=""
            aria-label="Close sidebar"
          >
            <X size={24} />
          </IconButton>
        )}
      </div>

      <div
        className={twMerge(
          "flex-1 overflow-y-auto overflow-x-hidden flex flex-col px-2 py-2 gap-2 min-h-0"
        )}
        data-state={isOpen ? "open" : "closed"}
      >
        <SidebarButton
          icon={<PlusCircle size={24} />}
          label="Create Audience"
          loading={isCreateLoading}
          disabled={isCreateLoading || !currentOrganization?._id}
          onClick={handleCreateNewAudience}
        />
        {featureFlags.data_onboarding === true && (
          <CollapsibleSidebarItem
            label="My Data"
            icon={<Database size={24} />}
            isOpen={isOpen}
            open={sidebarGroupOpen === "datasets"}
            onOpenChange={(open) => {
              if (open) {
                setSidebarGroupOpen("datasets");
              } else {
                if (sidebarGroupOpen === "datasets") return;
                setSidebarGroupOpen(null);
              }
            }}
          >
            <SidebarGroup className="pr-0">
              <SidebarGroupContent>
                <SidebarGroupItem
                  variant="subitem"
                  className="italic"
                  icon={<Plus size={16} />}
                  onClick={() => setNewDatasetModalOpen(true)}
                >
                  New Dataset
                </SidebarGroupItem>
                <SidebarGroupItem href="/datasets" onClick={maybeClose}>
                  All Datasets
                </SidebarGroupItem>
              </SidebarGroupContent>
            </SidebarGroup>
            {datasetsListQuery?.data?.items &&
              datasetsListQuery?.data?.items.length > 0 && (
                <>
                  <SidebarItem
                    variant="subgroup"
                    icon={<Clock size={18} />}
                    label="Recent Datasets"
                  />
                  <SidebarGroup>
                    <SidebarGroupContent>
                      {datasetsListQuery?.data?.items.map(
                        (dataset: Dataset) => (
                          <div
                            key={dataset._id}
                            className="flex flex-row items-center gap-2 relative"
                          >
                            <SidebarGroupItem
                              variant="subitem"
                              key={dataset._id}
                              className="flex flex-row items-center justify-between flex-1"
                              href={`/datasets/${dataset._id}`}
                            >
                              {dataset.name}
                            </SidebarGroupItem>
                            {isAdmin && (
                              <ClickCard
                                open={dataset._id === datasetPopoverOpenId}
                                onOpenChange={(open) => {
                                  if (open) {
                                    setDatasetPopoverOpenId(dataset._id);
                                  } else {
                                    setDatasetPopoverOpenId(null);
                                  }
                                }}
                              >
                                <ClickCardTrigger asChild>
                                  <Button
                                    className="absolute right-0 top-0 rounded-md w-8 h-8"
                                    variant="ghost"
                                    size="icon"
                                  >
                                    <Ellipsis size={16} />
                                  </Button>
                                </ClickCardTrigger>
                                <ClickCardContent
                                  side={"right"}
                                  align={"start"}
                                  sideOffset={12}
                                  ghostOffset={16}
                                  className="w-[280px]"
                                >
                                  <PopoverMenuItem
                                    onClick={() => {
                                      setDatasetPopoverOpenId(null);
                                      confirm({
                                        title: "Delete Dataset",
                                        description: `You are about to delete the dataset "${dataset.name}".
This action is irreversible and will permanently remove the dataset from your account.
Are you sure you want to proceed?`,
                                        onConfirm: () => {
                                          return handleDeleteDataset(
                                            dataset._id
                                          );
                                        },
                                      });
                                    }}
                                  >
                                    Delete
                                  </PopoverMenuItem>
                                </ClickCardContent>
                              </ClickCard>
                            )}
                          </div>
                        )
                      )}
                    </SidebarGroupContent>
                  </SidebarGroup>
                </>
              )}
          </CollapsibleSidebarItem>
        )}

        <CollapsibleSidebarItem
          icon={<UserRoundSearch size={24} />}
          label="Audience Builder"
          isOpen={isOpen}
          open={sidebarGroupOpen === "conversations"}
          onOpenChange={(open) => {
            if (open) {
              setSidebarGroupOpen("conversations");
            } else {
              if (sidebarGroupOpen === "conversations") return;
              setSidebarGroupOpen(null);
            }
          }}
        >
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarGroupItem
                variant="subitem"
                className="italic"
                icon={<Plus size={16} />}
                onClick={handleCreateNewAudience}
              >
                New Conversation
              </SidebarGroupItem>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarGroupItem href="/conversations" onClick={maybeClose}>
                All Conversations
              </SidebarGroupItem>
              {featureFlags.audience_delivery_destination && (
                <SidebarGroupItem href="/deliveries" onClick={maybeClose}>
                  Audience Delivery
                </SidebarGroupItem>
              )}
            </SidebarGroupContent>
          </SidebarGroup>

          {!isRecentLoading &&
            recentConversations &&
            recentConversations.length > 0 && (
              <>
                <SidebarItem
                  variant="subgroup"
                  icon={<Clock size={18} />}
                  label="Recent Conversations"
                />
                <SidebarGroup>
                  <SidebarGroupContent>
                    {recentConversations.map((conversation) => (
                      <SidebarGroupItem
                        key={conversation._id}
                        href={`/conversations/${conversation._id}/assistant`}
                        onClick={maybeClose}
                      >
                        {conversation.name || "Untitled"}
                      </SidebarGroupItem>
                    ))}
                  </SidebarGroupContent>
                </SidebarGroup>
              </>
            )}
        </CollapsibleSidebarItem>
      </div>

      <div
        className={twMerge("flex flex-col pb-4 px-2 gap-2")}
        data-state={isOpen ? "open" : "closed"}
      >
        {featureFlags.show_upgrade_plan === true && (
          <SidebarItem
            href="/upgrade-plan"
            icon={
              <Crown
                size={24}
                className="text-yellow-100"
                fill="currentColor"
              />
            }
            label="Upgrade Plan"
          />
        )}

        <SidebarItem
          href="/help"
          onClick={maybeClose}
          icon={<CircleHelp size={24} />}
          label="Help"
        />

        <CollapsibleSidebarItem
          icon={<Settings size={24} />}
          label="Settings"
          isOpen={isOpen}
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onClick={preventIfLocked}
        >
          <SidebarGroup>
            <SidebarGroupContent>
              {settingsConfig
                .filter(
                  (setting) =>
                    !setting.checkPermissions ||
                    setting.checkPermissions(featureFlags)
                )
                .map((setting) => (
                  <SidebarGroupItem
                    onClick={maybeClose}
                    key={setting.href}
                    href={setting.href}
                  >
                    <span className="flex-1 truncate font-normal">
                      {setting.title}
                    </span>
                  </SidebarGroupItem>
                ))}
            </SidebarGroupContent>
          </SidebarGroup>
        </CollapsibleSidebarItem>

        <SidebarItem
          onClick={logout}
          icon={<LogOut size={24} />}
          label="Logout"
        />
      </div>

      <NewDatasetModal
        open={newDatasetModalOpen}
        onOpenChange={setNewDatasetModalOpen}
      />
    </aside>
  );
};

const SidebarGroupItem = ({
  children,
  className,
  href,
  ...props
}: SidebarItemProps) => {
  return (
    <SidebarItem
      variant="subitem"
      onClick={props.onClick}
      className={twMerge(
        "text-sm rounded-md font-normal min-h-0 truncate pr-8",
        className
      )}
      href={href}
      {...props}
    >
      {children}
    </SidebarItem>
  );
};

function PopoverMenuItem({ children, ...props }: SidebarItemProps) {
  return (
    <SidebarItem
      variant="subitem"
      className="text-sm rounded-md font-normal min-h-0 truncate"
      {...props}
    >
      {children}
    </SidebarItem>
  );
}

export default Sidebar;
