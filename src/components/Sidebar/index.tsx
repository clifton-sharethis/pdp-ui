import cookies from "js-cookie";
import {
  Clock,
  Crown,
  Database,
  Home,
  LandPlot,
  Network,
  UsersRound,
  GitCompare,
  LogOut,
  PlusCircle,
  Settings,
  X,
  CircleHelp,
  UserRoundSearch,
  FolderTree,
  PackageCheck,
  MessageSquareQuote,
  AppWindow,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";

import { useAuth } from "@/contexts/Auth";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationFeatureFlags, {
  FeatureFlags,
} from "@/hooks/useOrganizationFeatureFlags";
import useRecentConversations from "@/hooks/useRecentConversations";
import useWindowSize from "@/hooks/useWindowSize";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";
import { useDatasetsListQuery } from "@/queries/dataset";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

import CollapsibleSidebarItem from "./CollapsibleSidebarItem";
import SidebarButton from "./SidebarButton";
import { SidebarGroup, SidebarGroupContent } from "./SidebarGroup";
import SidebarOrganization from "./SidebarOrganization";
import IconButton from "../IconButton";
import SidebarItem, { SidebarItemProps } from "./SidebarItem";

const openIdpApplications = () => {
  const token = cookies.get("apa_token") || "";
  if (token) {
    const urlEncodedToken = encodeURIComponent(token);
    const url = `https://idp.predactiv.com/login?token=${urlEncodedToken}`;
    window.open(url, "_blank");
  }
};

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
  {
    title: "API Keys",
    href: "/api-keys",
  },
  {
    title: "API Documentation",
    href: "/api-docs",
  },
];

const Sidebar = ({ logoSrc = "" }) => {
  // MARK: resources
  const navigate = useNavigate();
  const location = useLocation();
  const mouseInside = useRef(false);
  const navScrollRef = useRef<HTMLDivElement>(null);

  // MARK: stores
  const { currentOrganization } = useUserStore();
  const { logout } = useAuth();
  const {
    mode,
    isOpen,
    openSidebar,
    closeSidebar,
    isMobile,
    setIsMobile,
    autoExpandLocked,
  } = useSidebarStore();

  // MARK: state
  const [settingsOpen, setSettingsOpen] = useState(
    !!settingsConfig.find((setting) => setting.href === location.pathname)
  );
  const [isCreateLoading, setIsCreateLoading] = useState(false);
const [sidebarGroupOpen, setSidebarGroupOpen] = useState<
    "datasets" | "conversations" | "models" | null
  >(
    location.pathname.startsWith("/datasets")
      ? "datasets"
      : location.pathname.startsWith("/contextual-similarity") ||
          location.pathname.startsWith("/lookalike-models")
        ? "models"
        : location.pathname.startsWith("/conversations") ||
          location.pathname.startsWith("/deliveries") ||
          location.pathname.startsWith("/taxonomy-management") ||
          location.pathname === "/"
        ? "conversations"
        : null
  );

  // MARK: memos
  const isDynamic = mode === "dynamic";

  // MARK: queries
  const { data: recentConversations, isLoading: isRecentLoading } =
    useRecentConversations();
  const { query: datasetsListQuery } = useDatasetsListQuery();
  const { data: organizationData } = useCurrentOrganization();
  const featureFlags = useOrganizationFeatureFlags();
  // Org-level toggle for the controlled rollout: when set, the entire Audience
  // Builder section (Custom Audiences, Audience Delivery, Taxonomy Management)
  // is hidden. Used to restrict OPR agencies to Contextual Similarity only.
  const disableAudienceBuilder = featureFlags.disable_audience_builder === true;
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    organizationData?.organization?._id
  );
  const windowSize = useWindowSize();

  // MARK: effects
  useEffect(function syncSidebarGroupToPathname() {
    if (location.pathname.startsWith("/datasets")) {
      setSidebarGroupOpen("datasets");
    } else if (
      location.pathname.startsWith("/contextual-similarity") ||
      location.pathname.startsWith("/lookalike-models")
    ) {
      setSidebarGroupOpen("models");
    } else if (
      location.pathname.startsWith("/conversations") ||
      location.pathname.startsWith("/deliveries") ||
      location.pathname.startsWith("/taxonomy-management") ||
      location.pathname === "/"
    ) {
      setSidebarGroupOpen("conversations");
    }
  }, [location.pathname]);

  useEffect(function revealSettingsOnExpand() {
    // Settings lives at the bottom of the scrollable nav; when it opens, its
    // items render below the fold, so scroll them into view after the
    // expand animation settles.
    if (!settingsOpen) return;
    const el = navScrollRef.current;
    if (!el) return;
    const id = setTimeout(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }, 220);
    return () => clearTimeout(id);
  }, [settingsOpen]);

  useEffect(function syncMobileState() {
    const newIsMobile = windowSize.width < 768;
    setIsMobile(newIsMobile);
  }, [windowSize.width, setIsMobile]);

  useEffect(function syncAutoExpandState() {
    if (isDynamic && !isMobile && mouseInside.current === true && !autoExpandLocked) {
      openSidebar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoExpandLocked]);

  // MARK: handlers
  const maybeClose = () => {
    if (isMobile) {
      closeSidebar();
    }
  };

  const handleCreateNewAudience = async () => {
    setIsCreateLoading(true);

    let dataSource = null;

    if (organizationData?.organization?.defaultDataSource) {
      dataSource = organizationData.organization.defaultDataSource;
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
      // Delay opening sidebar to prevent quick mouse enter/leave triggers
      const timeoutId = setTimeout(() => {
        if (mouseInside.current) {
          openSidebar();
        }
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  };

  const handleMouseLeave = () => {
    mouseInside.current = false;

    if (isDynamic && !isMobile) {
      // Delay closing sidebar to match mouse enter delay
      setTimeout(() => {
        if (!mouseInside.current) {
          closeSidebar();
        }
      }, 300);
    }
  };

  // MARK: render
  const sidebarClasses = {
    mobile: {
      base: "fixed top-0 left-0 h-full z-20 w-[280px] transform transition-transform duration-200 ease-in-out",
      open: "translate-x-0",
      closed: "-translate-x-full",
    },
    dynamic: {
      base: "absolute top-0 left-0 h-full z-20 transition-[width] duration-200 ease-linear max-w-[300px]",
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
    "grid grid-rows-[auto_auto_1fr_auto] bg-white text-neutral-100 border-r overflow-hidden"
  );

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

      {/* Keep this grid slot present even when empty so the
          grid-rows-[auto_auto_1fr_auto] layout stays aligned. The button
          creates a Custom Audience, which is unavailable when Audience Builder
          is disabled. */}
      <div className={disableAudienceBuilder ? "" : "px-2 pb-2"}>
        {!disableAudienceBuilder && (
          <SidebarButton
            icon={<PlusCircle size={24} />}
            label="Create Audience"
            loading={isCreateLoading}
            disabled={isCreateLoading || !currentOrganization?._id}
            onClick={handleCreateNewAudience}
          />
        )}
      </div>

      <div
        ref={navScrollRef}
        className={twMerge(
          "flex-1 overflow-y-auto overflow-x-hidden flex flex-col px-2 py-2 gap-2 min-h-0",
          // Keep each nav item at its natural height; let the container scroll
          // instead of letting flexbox squash the top/bottom items to min-content.
          "[&>*]:shrink-0"
        )}
        data-state={isOpen ? "open" : "closed"}
      >
        <SidebarItem
          icon={<Home size={24} />}
          label="Home"
          href="/home"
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
                  href="/datasets/new"
                  icon={<PlusCircle size={18} />}
                >
                  New Dataset
                </SidebarGroupItem>
                <SidebarGroupItem
                  href="/datasets"
                  onClick={maybeClose}
                  icon={<Database size={18} />}
                  exact={false}
                >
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
                          </div>
                        )
                      )}
                    </SidebarGroupContent>
                  </SidebarGroup>
                </>
              )}
          </CollapsibleSidebarItem>
        )}

        {!disableAudienceBuilder && (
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
                href="/conversations"
                onClick={maybeClose}
                icon={<MessageSquareQuote size={18} />}
              >
                Custom Audiences
              </SidebarGroupItem>
              {featureFlags.audience_delivery_destination && (
                <SidebarGroupItem
                  href="/deliveries"
                  onClick={maybeClose}
                  icon={<PackageCheck size={18} />}
                >
                  Audience Delivery
                </SidebarGroupItem>
              )}

              {organizationData?.organization?.taxonomyFeatures?.enabled && (
                <SidebarGroupItem
                  href="/taxonomy-management"
                  exact={false}
                  onClick={maybeClose}
                  icon={<FolderTree size={18} />}
                >
                  Taxonomy Management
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
                  label="Recent Audiences"
                />
                <SidebarGroup>
                  <SidebarGroupContent>
                    {recentConversations.map((conversation) => (
                      <SidebarGroupItem
                        key={conversation._id}
                        href={`/conversations/${conversation._id}/assistant`}
                        onClick={maybeClose}
                        showTooltip
                      >
                        {conversation.name || "Untitled"}
                      </SidebarGroupItem>
                    ))}
                  </SidebarGroupContent>
                </SidebarGroup>
              </>
            )}
        </CollapsibleSidebarItem>
        )}

        {(featureFlags.contextual_similarity_models === true ||
          featureFlags.lookalike_models === true) && (
          <CollapsibleSidebarItem
            icon={<Network size={24} />}
            label="Models"
            isOpen={isOpen}
            open={sidebarGroupOpen === "models"}
            onOpenChange={(open) => {
              if (open) {
                setSidebarGroupOpen("models");
              } else {
                if (sidebarGroupOpen === "models") return;
                setSidebarGroupOpen(null);
              }
            }}
          >
            {featureFlags.contextual_similarity_models === true && (
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarGroupItem
                    href="/contextual-similarity"
                    onClick={maybeClose}
                    icon={<GitCompare size={18} />}
                    exact={false}
                  >
                    Contextual Similarity
                  </SidebarGroupItem>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
            {featureFlags.lookalike_models === true && (
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarGroupItem
                    href="/lookalike-models"
                    onClick={maybeClose}
                    icon={<UsersRound size={18} />}
                    exact={false}
                  >
                    Lookalike Models
                  </SidebarGroupItem>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </CollapsibleSidebarItem>
        )}

        {featureFlags?.idp_applications && (
          <SidebarItem
            onClick={openIdpApplications}
            className="cursor-pointer"
            icon={<AppWindow size={24} />}
          >
            Applications
          </SidebarItem>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-2 border-t border-neutral-400/60">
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
        </div>
      </div>

      <div
        className={twMerge("flex flex-col pb-4 px-2 gap-2")}
        data-state={isOpen ? "open" : "closed"}
      >
        <SidebarItem
          onClick={logout}
          icon={<LogOut size={24} />}
          label="Logout"
        />
      </div>

    </aside>
  );
};

const SidebarGroupItem = ({
  children,
  className,
  href,
  exact,
  ...props
}: SidebarItemProps) => {
  return (
    <SidebarItem
      variant="subitem"
      onClick={props.onClick}
      className={twMerge(
        "text-sm rounded-md font-normal min-h-0 truncate pr-8 ml-1.5",
        className
      )}
      href={href}
      exact={exact}
      {...props}
    >
      {children}
    </SidebarItem>
  );
};

export default Sidebar;
