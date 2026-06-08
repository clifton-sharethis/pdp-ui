import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";

import Navbar from "@/components/Navbar";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

import ConversationNavbar from "./ConversationNavbar";
import { TTab, Tabs } from "./Tabs";

export interface ConversationOutletContext {
  onUpdateAudience: () => void;
}

export function ConversationLayout() {
  const { mode, setMode } = useSidebarStore();
  const navigate = useNavigate();

  const pathname = useLocation().pathname;
  const pathSegments = pathname?.split("/") || [];
  // Handle detail view routes like /conversations/:id/custom-insights/:chartId
  // If the second-to-last segment is a valid tab, use that instead of the last segment
  const lastSegment = pathSegments[pathSegments.length - 1];
  const secondToLastSegment = pathSegments[pathSegments.length - 2];
  const validTabs = ["assistant", "custom-insights", "audience-delivery"];
  const currentTab = (validTabs.includes(secondToLastSegment)
    ? secondToLastSegment
    : lastSegment || "assistant") as TTab;

  const [notificationTab, setNotificationTab] = useState<TTab | null>(null);

  const {
    data: conversation,
    isLoading,
    isError,
    error,
  } = useCurrentConversation();
  const { email } = useUserStore();
  // const { isPublicTaxonomy } = useIsPublicTaxonomy();
  const featureFlags = useOrganizationFeatureFlags();
  const featureFlagsLoaded = Object.keys(featureFlags).length > 0;
  const isSyndicated = Boolean(conversation?.taxonomy?._id);

  const tabs = [
    (conversation?.createdBy?.email === email || isSyndicated) && "assistant",
    featureFlags.show_custom_insights && "custom-insights",
    featureFlags.audience_delivery_destination && "audience-delivery",
  ].filter(Boolean) as TTab[];

  const handleOnUpdateAudience = () => {
    const isInsightsEmpty =
      !conversation?.audience.keywords ||
      !conversation?.audience.countries ||
      conversation?.audience.keywords.length === 0 ||
      conversation?.audience.countries.length === 0;

    if (currentTab !== "custom-insights" && !isInsightsEmpty) {
      setNotificationTab("custom-insights");
    }
  };

  useEffect(() => {
    if (mode === "flow") {
      setMode("dynamic");
    }

    return () => {
      if (mode === "dynamic") {
        setMode("flow");
      }
    };
  }, [mode, setMode]);

  useEffect(() => {
    if (currentTab === "custom-insights") {
      setNotificationTab(null);
    }
  }, [currentTab]);

  useEffect(() => {
    if (conversation && featureFlagsLoaded && tabs.length > 0 && !tabs.includes(currentTab)) {
      const isNonCreator = conversation.createdBy?.email !== email;
      const target =
        isNonCreator && tabs.includes("custom-insights")
          ? "custom-insights"
          : tabs[0];
      navigate(target, { replace: true });
    }
  }, [conversation, featureFlagsLoaded, tabs, currentTab, navigate, email]);

  if (
    isLoading ||
    !featureFlagsLoaded ||
    (conversation && !tabs.includes(currentTab))
  ) {
    return (
      <div className="w-full h-full">
        <Navbar />
        <div className="grid place-items-center w-full h-full">
          <Loader2 className="animate-spin text-royal" />
        </div>
      </div>
    );
  }

  if ((isError && error.message === "Not found") || !conversation) {
    return (
      <div className="w-full h-full">
        <Navbar />
        <div className="grid align-center pt-24 lg:pt-32 w-full h-full">
          <div className="flex flex-col items-center">
            <h2 className="text-5xl sm:text-7xl lg:text-9xl font-bold gradient-text drop-shadow">
              404
            </h2>
            <p className="text-p">Conversation not found</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    <div className="w-full h-full">
      <Navbar />
      <div className="grid align-center pt-24 lg:pt-32 w-full h-full">
        <div className="flex flex-col items-center">
          <h2 className="text-5xl sm:text-7xl lg:text-9xl font-bold gradient-text drop-shadow">
            Oops!
          </h2>
          <p className="text-p">
            Something went wrong, please contact support.
          </p>
        </div>
      </div>
    </div>;
  }

  const outletContext: ConversationOutletContext = {
    onUpdateAudience: handleOnUpdateAudience,
  };

  return (
    <ConversationUIStoreProvider>
      <div className="flex flex-col h-full overflow-hidden">
        <ConversationNavbar
          conversation={conversation}
          onUpdateAudience={handleOnUpdateAudience}
        />
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-col flex-1 h-full min-w-0 relative overflow-hidden">
            <Tabs
              tabs={tabs}
              active={currentTab}
              notificationTab={notificationTab}
            />
            <div className="flex-1 min-h-0 h-full">
              <Outlet context={outletContext} />
            </div>
          </div>
        </div>
      </div>
    </ConversationUIStoreProvider>
  );
}
