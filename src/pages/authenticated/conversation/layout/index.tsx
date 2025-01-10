import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate, useParams, useLocation, Outlet } from "react-router";

import { ConversationUIStoreProvider } from "../../../../contexts/Conversation";
import ConversationNavbar from "./ConversationNavbar";
import AudienceDefinition from "./AudienceDefinition";
import { TTab, Tabs } from "./Tabs";
import useWindowSize from "../../../../hooks/useWindowSize";
import Navbar from "../../../../components/Navbar";
import { useConversationQuery } from "../../../../queries/conversation";
import useOrganizationFeatureFlags from "../../../../hooks/useOrganizationFeatureFlags";
import OnClickOutside from "../../../../components/OnClickOutside";
import { useUserStore } from "../../../../stores/use-user-store";
import { useSidebarStore } from "../../../../stores/use-sidebar-store";

function ConversationLayout() {
  const size = useWindowSize();
  const { mode, setMode } = useSidebarStore();
  const [definitionOpen, setDefinitionOpen] = useState(false);
  const navigate = useNavigate();

  const pathname = useLocation().pathname;
  const currentTab = (pathname?.split("/").at(-1) || "assistant") as TTab;

  const [notificationTab, setNotificationTab] = useState<TTab | null>(null);

  const params = useParams();
  const conversationId = params.conversationId as string;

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

  return (
    <ConversationUIStoreProvider>
      <div className="flex flex-col h-full">
        <ConversationNavbar conversation={conversation} />
        <div className="flex flex-1 min-h-0 max-md:pb-[55px]">
          <div className="flex-0 w-80 lg:w-96 h-full max-md:hidden">
            <AudienceDefinition
              conversation={conversation}
              onUpdateAudience={handleOnUpdateAudience}
            />
          </div>
          <div className="flex flex-col flex-1 h-full min-w-0 relative">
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
        <OnClickOutside onClickOutside={() => setDefinitionOpen(false)}>
          <div
            data-headlessui-state={definitionOpen ? "open" : "not-open"}
            className="fixed bottom-0 left-0 right-0 transition-all translate-y-[calc(100%-55px)] ui-open:translate-y-0 duration-300"
            id="audience-definition-mobile"
          >
            <div
              className="bg-black/20 rounded-t-[24px] absolute -z-10 -top-2 w-full h-6 blur-lg"
              onTouchStart={() => setDefinitionOpen((prev) => !prev)}
              onMouseDown={() => setDefinitionOpen((prev) => !prev)}
            />

            <div className="bg-neutral-500 rounded-t-[24px] pt-2 relative z-20 border-t border-neutral-400 max-h-[calc(80vh)] overflow-auto scrollbar-none">
              <button
                onTouchStart={() => setDefinitionOpen((prev) => !prev)}
                onMouseDown={() => setDefinitionOpen((prev) => !prev)}
                className="w-16 h-1.5 rounded-full bg-neutral-400 absolute top-1.5 z-20 left-1/2 -translate-x-1/2"
              ></button>
              <AudienceDefinition
                conversation={conversation}
                onUpdateAudience={handleOnUpdateAudience}
              />
            </div>
          </div>
        </OnClickOutside>
      )}
    </ConversationUIStoreProvider>
  );
}

export default ConversationLayout;
