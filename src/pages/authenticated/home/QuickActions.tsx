import {
  BarChart3,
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
    label: "Build an audience",
    icon: Users,
    featureFlag: null,
    primary: true,
  },
  {
    label: "Analyze insights",
    icon: BarChart3,
    featureFlag: "show_custom_insights",
    href: "/conversations",
  },
  {
    label: "Upload data",
    icon: Upload,
    featureFlag: "data_onboarding",
    href: "/datasets",
  },
  {
    label: "Create a lookalike model",
    icon: UserPlus,
    featureFlag: "lookalike_models",
    href: "/lookalike-models",
  },
  {
    label: "Create similar URLs",
    icon: LinkIcon,
    featureFlag: "contextual_similarity_models",
    href: "/conversations",
  },
];

type FeatureCard = {
  title: string;
  description: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  featureFlag: string | null;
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
  },
  {
    title: "Lookalike Audience",
    description:
      "Create an audience that mirrors the attributes of your target customers using modeled expansion.",
    icon: Users,
    iconBg: "bg-green-200",
    iconColor: "text-green-50",
    featureFlag: "lookalike_models",
  },
  {
    title: "URL Audience",
    description:
      "Create audience based on users who visited URLs in previous 90 days from 3000+ sites.",
    icon: Globe,
    iconBg: "bg-pink-300",
    iconColor: "text-pink-50",
    featureFlag: "contextual_similarity_models",
  },
  {
    title: "Syndicated Audience",
    description:
      "Build audiences from curated segments built on pre-selected keywords and topics, designed for omnichannel activation.",
    icon: Layers,
    iconBg: "bg-blue-300",
    iconColor: "text-blue-50",
    featureFlag: "syndicated_audiences",
  },
  {
    title: "Purchase-Based Audience",
    description:
      "Build audiences using purchase transaction data from debit and credit card across brands, categories, and store segments.",
    icon: ShoppingCart,
    iconBg: "bg-yellow-200",
    iconColor: "text-yellow-50",
    featureFlag: "purchase_based_data",
  },
];

export function QuickActions() {
  const navigate = useNavigate();
  const featureFlags = useOrganizationFeatureFlags();
  const { data: organizationData } = useCurrentOrganization();
  const { data: orgDataSources } = useOrgDataSourcesQuery(
    organizationData?.organization?._id,
  );
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateAudience = async () => {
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

    navigate(`/conversations/${conversation._id}/assistant`);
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

  return (
    <section className="w-full mt-14">
      <h2 className="text-h5 sb text-neutral-100">Quick Actions</h2>

      {/* Pill buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {PILLS.map((pill) => {
          const Icon = pill.icon;
          const enabled = isEnabled(pill.featureFlag);

          if (pill.primary) {
            return (
              <button
                key={pill.label}
                type="button"
                disabled={isCreating}
                onClick={() => handlePillClick(pill)}
                className="inline-flex items-center gap-2 h-9 rounded-full bg-royal px-4 text-small font-medium text-neutral-white hover:bg-royal-light transition disabled:opacity-70"
              >
                <Icon size={15} />
                {pill.label}
              </button>
            );
          }

          return (
            <button
              key={pill.label}
              type="button"
              disabled={!enabled}
              onClick={() => enabled && handlePillClick(pill)}
              className={`inline-flex items-center gap-2 h-9 rounded-full border px-4 text-small font-medium transition ${
                enabled
                  ? "border-neutral-400 bg-neutral-white text-neutral-200 hover:border-royal-200 hover:text-royal"
                  : "border-neutral-400 bg-neutral-white text-neutral-300 opacity-50 cursor-not-allowed"
              }`}
            >
              <Icon size={15} />
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Feature cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURE_CARDS.map((card) => {
          const Icon = card.icon;
          const available = isEnabled(card.featureFlag);

          return (
            <div
              key={card.title}
              className={`rounded-xl border bg-neutral-white p-5 shadow-sm flex flex-col ${
                available
                  ? "border-neutral-500 cursor-pointer hover:border-royal-200 transition"
                  : "border-mint/30"
              }`}
              onClick={available ? handleCreateAudience : undefined}
              role={available ? "button" : undefined}
              tabIndex={available ? 0 : undefined}
              onKeyDown={
                available
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleCreateAudience();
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/upgrade-plan");
                  }}
                  className="mt-4 w-full h-9 rounded-full bg-mint text-small font-medium text-neutral-white hover:bg-mint/90 transition"
                >
                  Contact Support
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
