import {
  BarChart3,
  Check,
  Copy,
  Globe,
  Layers,
  Link as LinkIcon,
  ShoppingCart,
  Upload,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import Modal from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { useOrgDataSourcesQuery } from "@/queries/org-data-sources";

type QuickActionPill = {
  label: string;
  icon: LucideIcon;
  featureFlag: string | null;
  primary?: boolean;
  href?: string;
};

const PILLS: QuickActionPill[] = [
  {
    label: "Build Audience",
    icon: Users,
    featureFlag: null,
    primary: true,
  },
  {
    label: "Upload Data",
    icon: Upload,
    featureFlag: "data_onboarding",
    href: "/datasets/new",
  },
  {
    label: "Create Lookalike Model",
    icon: UserPlus,
    featureFlag: "lookalike_models",
    href: "/lookalike-models/new",
  },
  {
    label: "Create Contextual Similarity Model",
    icon: LinkIcon,
    featureFlag: "contextual_similarity_models",
    href: "/contextual-similarity/new",
  },
];

type FeatureCard = {
  title: string;
  description: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  featureFlag: string | null;
  audienceType: string;
  comingSoon?: boolean;
};

const AUDIENCE_MESSAGES: Record<string, string> = {
  behavioral: "I want to build a behavioral audience",
  lookalike:  "I want to build a lookalike audience",
  url:        "I want to build a URL audience",
  syndicated: "I want to build a syndicated audience",
  purchase:   "I want to build a purchase-based audience",
};

const FEATURE_CARDS: FeatureCard[] = [
  {
    title: "Behavioral Audience",
    description:
      "Create audiences based on observed intent and engagement signals, using browsing patterns, content consumption, and interaction behaviors.",
    icon: BarChart3,
    iconBg: "bg-royal-300",
    iconColor: "text-royal",
    featureFlag: null,
    audienceType: "behavioral",
  },
  {
    title: "Lookalike Audience",
    description:
      "Create an audience that mirrors the attributes of your target customers using modeled expansion.",
    icon: Users,
    iconBg: "bg-green-200",
    iconColor: "text-green-50",
    featureFlag: "lookalike_models",
    audienceType: "lookalike",
  },
  {
    title: "URL Audience",
    description:
      "Create audience based on users who visited URLs in previous 90 days from 3000+ sites.",
    icon: Globe,
    iconBg: "bg-pink-300",
    iconColor: "text-pink-50",
    featureFlag: "contextual_similarity_models",
    audienceType: "url",
    comingSoon: true,
  },
  {
    title: "Syndicated Audience",
    description:
      "Build audiences from curated segments built on pre-selected keywords and topics, designed for omnichannel activation.",
    icon: Layers,
    iconBg: "bg-blue-300",
    iconColor: "text-blue-50",
    featureFlag: "syndicated_audiences",
    audienceType: "syndicated",
  },
  {
    title: "Purchase-Based Audience",
    description:
      "Build audiences using purchase transaction data from debit and credit card across brands, categories, and store segments.",
    icon: ShoppingCart,
    iconBg: "bg-yellow-200",
    iconColor: "text-yellow-50",
    featureFlag: "purchase_based_data",
    audienceType: "purchase",
  },
];

export function QuickActions() {
  const navigate = useNavigate();
  const featureFlags = useOrganizationFeatureFlags();
  // When Audience Builder is disabled for the org, Custom Audience creation
  // (the /conversations flow) is blocked. Every feature card and the primary
  // "Build Audience" pill funnel into that flow, so they're hidden here too.
  const disableAudienceBuilder = featureFlags.disable_audience_builder === true;
  const { data: organizationData, isPending: flagsPending } = useCurrentOrganization();
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    organizationData?.organization?._id,
  );
  const [isCreating, setIsCreating] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const handleCreateAudience = async (audienceType?: string) => {
    if (isCreating) return;
    setIsCreating(true);

    let dataSource = null;
    if (organizationData?.organization?.defaultDataSource) {
      dataSource = organizationData.organization.defaultDataSource;
    } else {
      dataSource = orgDataSources?.[0];
    }

    const conversation = await API.createConversation({
      dataSource,
    }).finally(() => {
      setIsCreating(false);
    });

    const path = `/conversations/${conversation._id}/assistant`;
    const message = audienceType ? AUDIENCE_MESSAGES[audienceType] : undefined;
    navigate(path, message ? { state: { initialMessage: message } } : undefined);
  };

  const handlePillClick = (pill: QuickActionPill) => {
    if (pill.primary) {
      handleCreateAudience();
    } else if (pill.href) {
      navigate(pill.href);
    }
  };

  const isEnabled = (flag: string | null) =>
    flag === null || featureFlags[flag] === true;

  // Pills with an href navigate to standalone routes (datasets, models); the
  // primary pill (no href) creates a conversation, which is blocked when
  // Audience Builder is disabled. All feature cards create conversations.
  const visiblePills = disableAudienceBuilder
    ? PILLS.filter((pill) => pill.href !== undefined)
    : PILLS;
  const visibleCards = disableAudienceBuilder ? [] : FEATURE_CARDS;

  return (
    <section className="w-full mt-14">
      <h2 className="text-h5 sb text-neutral-100">Quick Actions</h2>

      {/* Pill buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {visiblePills.map((pill) => {
          const Icon = pill.icon;
          const enabled = isEnabled(pill.featureFlag);

          if (pill.primary) {
            return (
              <Button
                key={pill.label}
                type="button"
                variant="default"
                loading={isCreating}
                onClick={() => handlePillClick(pill)}
                className="gap-2"
              >
                <Icon size={15} />
                {pill.label}
              </Button>
            );
          }

          return (
            <Button
              key={pill.label}
              type="button"
              variant="outline"
              disabled={!enabled}
              onClick={() => enabled && handlePillClick(pill)}
              className="gap-2"
            >
              <Icon size={15} />
              {pill.label}
            </Button>
          );
        })}
      </div>

      {/* Feature cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {flagsPending
          ? Array.from({ length: visibleCards.length }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-neutral-500 bg-neutral-white p-5 shadow-sm animate-pulse h-44"
              />
            ))
          : visibleCards.map((card) => {
          const Icon = card.icon;
          const available = isEnabled(card.featureFlag);
          const comingSoon = available && card.comingSoon === true;
          const interactive = available && !comingSoon;

          return (
            <div
              key={card.title}
              className={`rounded-xl border bg-neutral-white p-5 shadow-sm flex flex-col ${
                interactive
                  ? "border-neutral-500 cursor-pointer hover:border-royal-200 transition"
                  : "border-mint/30"
              }`}
              onClick={
                interactive ? () => handleCreateAudience(card.audienceType) : undefined
              }
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleCreateAudience(card.audienceType);
                      }
                    }
                  : undefined
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-lg ${card.iconBg}`}
                >
                  <Icon size={20} className={card.iconColor} />
                </div>
                {comingSoon && (
                  <span className="shrink-0 text-mini sb rounded-full bg-royal-300 text-royal px-2.5 py-1">
                    Coming Soon
                  </span>
                )}
                {!available && (
                  <span className="shrink-0 text-mini sb rounded-full bg-[#FFF0E6] text-[#E67E22] px-2.5 py-1">
                    Upgrade required
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-p font-medium text-neutral-100">
                {card.title}
              </h3>
              <p className="mt-1 text-small text-neutral-300 flex-1">
                {card.description}
              </p>

              {!available && (
                <Button
                  type="button"
                  variant="default"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSupportOpen(true);
                  }}
                  className="mt-4 w-full bg-mint hover:bg-mint/90"
                >
                  Contact Support
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={supportOpen}
        onOpenChange={setSupportOpen}
        title="Contact Support"
        wrapperClassName="max-w-sm"
        footer={
          <Button
            type="button"
            variant="default"
            className="w-full"
            onClick={() => setSupportOpen(false)}
          >
            Close
          </Button>
        }
      >
        <p className="text-sm text-neutral-300">
          Our support team is here to help you with any questions or issues.
        </p>
        <div className="mt-3 rounded-lg bg-neutral-600 p-3 flex items-center justify-between gap-2">
          <a
            href="mailto:platform-support@predactiv.com"
            className="text-sm text-royal-100 hover:underline truncate"
          >
            platform-support@predactiv.com
          </a>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="shrink-0"
            onClick={() => {
              navigator.clipboard.writeText("platform-support@predactiv.com");
              setEmailCopied(true);
              setTimeout(() => setEmailCopied(false), 2000);
            }}
          >
            {emailCopied ? <Check size={14} /> : <Copy size={14} />}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
