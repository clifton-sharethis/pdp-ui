import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import {
  ArrowRight,
  Database,
  Link2,
  MessageSquare,
  Rocket,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import prettyBytes from "pretty-bytes";
import { useMemo } from "react";
import { Link } from "react-router";

import { StatusBadge, type StatusIntent } from "@/components/StatusBadge";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import useRecentConversations from "@/hooks/useRecentConversations";
import { calcDatasetSize } from "@/lib/data-onboarding/calcDatasetSize";
import { API } from "@/lib/services/api";
import {
  audienceDeliveryStatusToIntent,
  contextualSimilarityStatusToIntent,
  datasetStatusToIntent,
} from "@/lib/statusIntentMaps";
import { Audience } from "@/models/Audience";
import { ContextualSimilarityModel } from "@/models/ContextualSimilarityModel";
import { useDatasetsSearchQuery } from "@/queries/dataset";

dayjs.extend(RelativeTime);

const RECENT_LIMIT = 5;

type Item = {
  key: string;
  name: string;
  statusIntent?: StatusIntent;
  statusLabel?: string;
  meta: string;
  href: string;
};

type Column = {
  title: string;
  icon: LucideIcon;
  iconColor: string;
  items: Item[];
  href: string;
  viewAllLabel: string;
  emptyText: string;
};

function humanizeStatus(status?: string): string | undefined {
  if (!status) return undefined;
  return status
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function audienceDetailHref(audience: Audience): string {
  const taxonomyId = audience.apa?.taxonomy?._id;
  const nodeId =
    audience.apa?.taxonomy?.nodeId ?? audience.apa?.taxonomy?.node_id;
  if (taxonomyId && nodeId !== undefined) {
    return `/taxonomy-management/${taxonomyId}/audience/${nodeId}/audience-delivery`;
  }
  return `/conversations/${audience.apa?.conversationId}/audience-delivery`;
}

export function RecentActivities() {
  const featureFlags = useOrganizationFeatureFlags();
  // Conversations and Deliveries belong to the Audience Builder section; when
  // it's disabled their routes are blocked, so hide those activity columns too.
  const disableAudienceBuilder = featureFlags.disable_audience_builder === true;

  const conversationsQuery = useRecentConversations();

  const audiencesQuery = useQuery({
    queryKey: ["audiences", "recent", RECENT_LIMIT],
    queryFn: () =>
      API.getCrud<Audience>("organizations/audiences", {
        limit: RECENT_LIMIT,
        sort: "updated_at,-1",
        fields: ["_id", "name", "status", "updated_at", "apa"],
      }),
    enabled: featureFlags.audience_delivery_destination === true,
  });

  const contextualSimilarityQuery = useQuery({
    queryKey: ["contextual-similarity-models", "recent", RECENT_LIMIT],
    queryFn: () =>
      API.getCrud<ContextualSimilarityModel>("contextual_similarity_models", {
        limit: RECENT_LIMIT,
        sort: "updated_at,-1",
      }),
    enabled: featureFlags.contextual_similarity_models === true,
  });

  const lookalikeQuery = useQuery({
    queryKey: ["lookalike-models"],
    queryFn: async () => {
      const response = await API.getLookalikeModels({});
      return Array.isArray(response.items) ? response.items : [];
    },
    enabled: featureFlags.lookalike_models === true,
  });

  const datasetsQuery = useDatasetsSearchQuery();

  const columns = useMemo<Column[]>(() => {
    const list: Column[] = [];

    if (!disableAudienceBuilder) {
      list.push({
        title: "Recent Conversations",
        icon: MessageSquare,
        iconColor: "text-pink-100",
        href: "/conversations",
        viewAllLabel: "View all conversations",
        emptyText: "No recent conversations.",
        items: (conversationsQuery.data ?? [])
          .slice(0, RECENT_LIMIT)
          .map((c) => ({
            key: c._id ?? c.name ?? "",
            name: c.name || "Untitled",
            meta: c.updatedAt ? dayjs(c.updatedAt).fromNow() : "",
            href: `/conversations/${c._id}/assistant`,
          })),
      });
    }

    if (featureFlags.audience_delivery_destination === true && !disableAudienceBuilder) {
      list.push({
        title: "Recent Deliveries",
        icon: Rocket,
        iconColor: "text-royal",
        href: "/deliveries",
        viewAllLabel: "View all deliveries",
        emptyText: "No recent deliveries.",
        items: (audiencesQuery.data?.items ?? [])
          .slice(0, RECENT_LIMIT)
          .map((a) => {
            const updated = a.updatedAt ?? a.updated_at;
            return {
              key: a._id ?? a.name ?? "",
              name: a.name || "Untitled",
              statusIntent: a.status
                ? audienceDeliveryStatusToIntent(a.status)
                : undefined,
              statusLabel: humanizeStatus(a.status),
              meta: updated ? dayjs(updated).fromNow() : "",
              href: audienceDetailHref(a),
            };
          }),
      });
    }

    if (featureFlags.lookalike_models === true) {
      list.push({
        title: "Recent Models",
        icon: Sparkles,
        iconColor: "text-mint-100",
        href: "/lookalike-models",
        viewAllLabel: "View all models",
        emptyText: "No recent models.",
        items: (lookalikeQuery.data ?? [])
          .slice(0, RECENT_LIMIT)
          .map((m: { _id: string; modelName?: string; status?: string; createdAt?: string }) => ({
            key: m._id,
            name: m.modelName || "Unnamed Model",
            statusIntent: m.status ? datasetStatusToIntent(m.status) : undefined,
            statusLabel: humanizeStatus(m.status),
            meta: m.createdAt ? dayjs(m.createdAt).fromNow() : "",
            href: `/datasets/${m._id}`,
          })),
      });
    }

    if (featureFlags.data_onboarding === true) {
      list.push({
        title: "Recent Datasets",
        icon: Database,
        iconColor: "text-purple-100",
        href: "/datasets",
        viewAllLabel: "View all datasets",
        emptyText: "No recent datasets.",
        items: (datasetsQuery.query.data?.items ?? [])
          .slice(0, RECENT_LIMIT)
          .map((d) => {
            const size = calcDatasetSize({ history: d.history ?? [] });
            const metaParts: string[] = [];
            if (size > 0) metaParts.push(prettyBytes(size));
            if (d.createdAt) metaParts.push(dayjs(d.createdAt).fromNow());
            return {
              key: d._id,
              name: d.name || "Untitled",
              meta: metaParts.join(" · "),
              href: `/datasets/${d._id}`,
            };
          }),
      });
    }

    if (featureFlags.contextual_similarity_models === true) {
      list.push({
        title: "Recent Similar URLs",
        icon: Link2,
        iconColor: "text-blue-100",
        href: "/contextual-similarity",
        viewAllLabel: "View all similar URL models",
        emptyText: "No recent similar URL models.",
        items: (contextualSimilarityQuery.data?.items ?? []).map((m) => {
          const updatedAt = (m as ContextualSimilarityModel & { updatedAt?: string }).updatedAt;
          return {
            key: m._id ?? m.id ?? m.name,
            name: m.name || "Untitled",
            statusIntent: contextualSimilarityStatusToIntent(m.status),
            statusLabel: humanizeStatus(m.status),
            meta: updatedAt ? dayjs(updatedAt).fromNow() : "",
            href: `/contextual-similarity/${m._id ?? m.id}`,
          };
        }),
      });
    }

    return list;
  }, [
    conversationsQuery.data,
    audiencesQuery.data,
    lookalikeQuery.data,
    contextualSimilarityQuery.data,
    datasetsQuery.query.data,
    featureFlags,
    disableAudienceBuilder,
  ]);

  if (columns.length === 0) return null;

  return (
    <section className="w-full">
      <h2 className="text-h5 sb text-neutral-100">
        Recent Organization Activities
      </h2>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {columns.map((col) => {
          const Icon = col.icon;
          return (
            <div
              key={col.title}
              className="rounded-xl border border-neutral-500 bg-neutral-white p-4 shadow-sm flex flex-col"
            >
              <div className="flex items-center gap-2">
                <Icon size={16} className={col.iconColor} aria-hidden />
                <h3 className="text-p font-medium text-neutral-100">
                  {col.title}
                </h3>
              </div>

              {col.items.length === 0 ? (
                <p className="mt-5 flex-1 text-small text-neutral-300">
                  {col.emptyText}
                </p>
              ) : (
                <ul className="mt-5 flex-1 space-y-3">
                  {col.items.map((item) => (
                    <li key={item.key}>
                      <Link
                        to={item.href}
                        className="group block -mx-2 rounded-md px-2 py-2"
                      >
                        <div className="text-small font-medium text-neutral-100 group-hover:text-royal transition-colors truncate">
                          {item.name}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          {item.statusIntent && item.statusLabel && (
                            <StatusBadge
                              intent={item.statusIntent}
                              className="px-1.5 py-px text-[10px] leading-none"
                            >
                              {item.statusLabel}
                            </StatusBadge>
                          )}
                          {item.statusIntent && item.meta && (
                            <span className="text-mini text-neutral-300">
                              •
                            </span>
                          )}
                          {item.meta && (
                            <span className="text-mini text-neutral-300">
                              {item.meta}
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 -mx-4 border-t border-neutral-500 pt-3 flex justify-center">
                <Link
                  to={col.href}
                  className="inline-flex items-center gap-1 text-small sb text-royal hover:text-royal-light transition"
                >
                  {col.viewAllLabel} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
