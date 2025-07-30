import { Loader2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router";

import Navbar from "@/components/Navbar";
import { ConversationUIStoreProvider } from "@/contexts/Conversation";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import useWindowSize from "@/hooks/useWindowSize";
import { cn } from "@/lib/utils";
import { useConversationQuery } from "@/queries/conversation";
import { useSidebarStore } from "@/stores/use-sidebar-store";
import { useUserStore } from "@/stores/use-user-store";

import AudienceDefinition from "./AudienceDefinition";
import ConversationNavbar from "./ConversationNavbar";
import { TTab, Tabs } from "./Tabs";

export function ConversationLayout() {
  const size = useWindowSize();
  const { mode, setMode } = useSidebarStore();
  const [definitionOpen, setDefinitionOpen] = useState(false);
  const navigate = useNavigate();

  const pathname = useLocation().pathname;
  const currentTab = (pathname?.split("/")[pathname?.split("/").length - 1] ||
    "assistant") as TTab;

  const [notificationTab, setNotificationTab] = useState<TTab | null>(null);

  const params = useParams();
  const conversationId = params.id as string;

  const {
    data: conversation,
    isLoading,
    isError,
    error,
  } = useConversationQuery(conversationId);
  const { email } = useUserStore();
  const featureFlags = useOrganizationFeatureFlags();

  const tabs = [
    conversation?.createdBy?.email === email && "assistant",
    featureFlags.show_custom_insights && "custom-insights",
    featureFlags.audience_delivery_destination &&
      !conversation?.taxonomy?._id &&
      !conversation?.taxonomy?.nodeId &&
      "audience-delivery",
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
    if (
      conversation &&
      conversation.createdBy?.email !== email &&
      currentTab === "assistant"
    ) {
      navigate(`custom-insights`);
    }
  }, [email, conversation, currentTab, conversationId, navigate]);

  if (
    isLoading ||
    (conversation?.createdBy?.email !== email && currentTab === "assistant")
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

  const handleToggleDefinitionOpen = (
    e:
      | React.MouseEvent<HTMLDivElement | HTMLButtonElement, MouseEvent>
      | React.TouchEvent<HTMLDivElement | HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDefinitionOpen((prev) => !prev);
  };

  return (
    <ConversationUIStoreProvider>
      <div className="flex flex-col h-full overflow-hidden">
        <ConversationNavbar
          conversation={conversation}
          onUpdateAudience={handleOnUpdateAudience}
        />
        <div className="flex flex-1 min-h-0 max-md:pb-[55px] overflow-hidden">
          <div className="flex-0 w-80 lg:w-[36rem] h-full max-md:hidden">
            <AudienceDefinition
              conversation={conversation}
              onUpdateAudience={handleOnUpdateAudience}
            />
          </div>
          <div className="flex flex-col flex-1 h-full min-w-0 relative overflow-hidden">
            <Tabs
              tabs={tabs}
              active={currentTab}
              notificationTab={notificationTab}
            />
            <div className="flex-1 min-h-0 h-full">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
      {size.width < 768 && (
        <div
          data-headlessui-state={definitionOpen ? "open" : "not-open"}
          className="fixed bottom-0 left-0 right-0 transition-all translate-y-[calc(100%-20vh-55px)] ui-open:translate-y-0 duration-300"
          id="audience-definition-mobile"
        >
          <div
            className={cn(
              "bg-black/20 rounded-t-[24px] w-full h-[20vh] blur-lg",
              {
                "pointer-events-none opacity-0": !definitionOpen,
              }
            )}
            onTouchEnd={handleToggleDefinitionOpen}
            onMouseDown={handleToggleDefinitionOpen}
          />

          <div
            className="bg-neutral-500 rounded-t-[24px] pt-2 relative z-20 border-t border-neutral-400 h-[calc(80vh)]"
            onTouchEnd={
              !definitionOpen ? handleToggleDefinitionOpen : undefined
            }
            onMouseDown={
              !definitionOpen ? handleToggleDefinitionOpen : undefined
            }
          >
            <AudienceDefinition
              conversation={conversation}
              onUpdateAudience={handleOnUpdateAudience}
            />
          </div>
        </div>
      )}
    </ConversationUIStoreProvider>
  );
}
