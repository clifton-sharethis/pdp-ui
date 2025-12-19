import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import RelativeTime from "dayjs/plugin/relativeTime";
import {
  MessageSquareQuote,
  MessageSquareShare,
  PieChart,
  Trash,
  Tag,
  Globe,
  Clock,
  Database,
  User,
} from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { Badge } from "@/components/Badge";
import ListViewPageLayout from "@/components/ListViewPageLayout";
import { SearchInput } from "@/components/SearchInput";
import Select from "@/components/Select";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  SimpleTableProps,
  SortBy,
} from "@/components/SimpleTable";
import SimpleTooltip from "@/components/SimpleTooltip";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCrudQuery from "@/hooks/useCrudQuery";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { truncateArray } from "@/lib/utils/truncateArray";
import { Conversation } from "@/models/Conversation";
import { useUserStore } from "@/stores/use-user-store";

dayjs.extend(RelativeTime);

interface ConversationContentProps {
  name: Conversation["name"];
  dataSource?: Conversation["dataSource"];
  updatedAt: Conversation["updatedAt"];
  audience?: {
    countries?: Conversation["audience"]["countries"];
    tags?: Conversation["audience"]["tags"];
    keywords?: Conversation["audience"]["keywords"];
  };
  className?: string;
}

function ConversationContent({
  name,
  dataSource,
  updatedAt,
  audience,
  className,
}: ConversationContentProps) {
  const { countries = [], tags = [], keywords = [] } = audience || {};

  const truncatedCountries = truncateArray(countries, 4);
  const countriesText =
    truncatedCountries.remaining !== null
      ? `${truncatedCountries.items.join(", ")} +${truncatedCountries.remaining} more`
      : truncatedCountries.items.join(", ");

  const truncatedKeywords = truncateArray(keywords, 3);

  return (
    <div className={twMerge("flex flex-col gap-1.5", className)}>
      <h3 className="font-semibold text-neutral-100">{name}</h3>
      <div className="flex flex-wrap gap-y-2 gap-x-4 text-sm text-neutral-200">
        {dataSource && (
          <SimpleTooltip value="Data Source" delayDuration={150} side="bottom">
            <div className="flex items-center gap-1 whitespace-nowrap">
              <Database className="w-3.5 h-3.5 flex-shrink-0" />
              {dataSource.name}
            </div>
          </SimpleTooltip>
        )}

        <SimpleTooltip value="Last Updated" delayDuration={150} side="bottom">
          <div className="flex items-center gap-1 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 flex-shrink-0" />
            {dayjs(updatedAt).fromNow()}
          </div>
        </SimpleTooltip>

        {countries.length > 0 && (
          <SimpleTooltip
            value="Target Countries"
            delayDuration={150}
            side="bottom"
          >
            <div className="flex items-center gap-1 whitespace-nowrap">
              <Globe className="w-3.5 h-3.5 flex-shrink-0" />
              {countriesText}
            </div>
          </SimpleTooltip>
        )}

        {tags.length > 0 && (
          <SimpleTooltip
            value="Audience Tags"
            delayDuration={150}
            side="bottom"
          >
            <div className="flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 flex-shrink-0" />
              <div className="flex flex-wrap gap-1">
                {tags.map((tag) => (
                  <Badge key={tag} variant="gray">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </SimpleTooltip>
        )}
      </div>

      {keywords.length > 0 && (
        <div className="mt-2 lg:hidden">
          <span className="text-xs text-neutral-200 mb-1 block">Keywords</span>
          <div className="flex flex-wrap gap-1">
            {truncatedKeywords.items.map((keyword) => (
              <Badge key={keyword} variant="gray">
                {keyword}
              </Badge>
            ))}
            {truncatedKeywords.remaining !== null && (
              <Badge variant="gray">+{truncatedKeywords.remaining} more</Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Conversations() {
  const navigate = useNavigate();
  const featureFlags = useOrganizationFeatureFlags();
  const confirm = useConfirmDialog();
  const queryClient = useQueryClient();
  const { _id: userId, currentOrganization, email: userEmail } = useUserStore();

  const { mutateAsync: removeConversation } = useMutation({
    mutationFn: async (conversation: Conversation) => {
      if (conversation.taxonomy?._id && conversation?.taxonomy?.nodeId) {
        await API.deleteTaxonomyNode(
          conversation.taxonomy?._id,
          conversation.taxonomy.nodeId
        );
      }
      return API.removeConversation(conversation._id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["recentConversations"] });
    },
  });

  const createdByOptionsQuery = useQuery({
    queryKey: [
      "conversations",
      "createdByOptions",
      userId,
      currentOrganization,
    ],
    queryFn: () => API.getConversationCreatedByOptions(),
  });

  const {
    query: conversations,
    sortBy,
    setSortBy,
    page,
    setPage,
    filters,
    setFilters,
    search,
    setSearch,
  } = useCrudQuery<Conversation>("conversations", {
    sortBy: { key: "updatedAt", direction: "desc" },
    filters: userEmail ? { "createdBy.email": userEmail } : {},
    fields: [
      "_id",
      "name",
      "updated_at",
      "data_source",
      "audience.status",
      "audience.tags",
      "audience.keywords",
      "audience.countries",
      "audience.type",
      "taxonomy._id",
      "taxonomy.node_id",
      "created_by.email",
    ],
  });

  useEffect(() => {
    if (conversations.isError) {
      toast.error("Failed to fetch conversations");
    }
  }, [conversations.isError]);

  useEffect(() => {
    const resetFilterIfUserHasNoConversations = () => {
      if (
        createdByOptionsQuery.data &&
        userEmail &&
        !createdByOptionsQuery.data.includes(userEmail)
      ) {
        setFilters((filters) => {
          const newFilters = { ...filters };
          delete newFilters["createdBy.email"];
          return newFilters;
        });
      }
    };

    resetFilterIfUserHasNoConversations();
  }, [createdByOptionsQuery.data, userEmail, setFilters]);

  const handleRowAction = async (
    actionId: string,
    conversation: Conversation
  ) => {
    const { _id } = conversation;

    switch (actionId) {
      case "go-conversation":
        navigate(`/conversations/${_id}/assistant`);
        break;
      case "go-custom-insights":
        navigate(`/conversations/${_id}/custom-insights`);
        break;
      case "delete-conversation":
        confirm({
          title: "Delete Conversation",
          description: "Are you sure you want to delete this conversation?",
          onConfirm: async () => {
            try {
              await removeConversation(conversation);
              toast.success("Conversation deleted successfully");
            } catch {
              toast.error("Failed to delete conversation");
            }
          },
        });
        break;
      default:
        break;
    }
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleSortByChange = (value: SortBy) => {
    setSortBy(value);
  };

  const handleSearchClear = () => {
    setSearch("");
  };

  const handleCreatedByChange = (value: string) => {
    if (value) {
      setFilters((filters) => ({
        ...filters,
        "createdBy.email": value,
      }));
    } else {
      setFilters((filters) => {
        const newFilters = { ...filters };
        delete newFilters["createdBy.email"];
        return newFilters;
      });
    }
  };

  const tableConfig: Pick<
    SimpleTableProps<Conversation>,
    "columns" | "actions"
  > = {
    columns: [
      {
        label: "Conversation",
        key: "name",
        sortable: true,
        headClassName: "w-full",
        cellClassName: "w-full",
        render: (_, formatted: string, row: Conversation) => (
          <ConversationContent
            name={formatted}
            dataSource={row.dataSource}
            updatedAt={row.updatedAt}
            audience={row.audience}
            className="hidden lg:block"
          />
        ),
      },
      {
        label: "Keywords",
        key: "audience.keywords",
        headClassName: "w-[400px] min-w-[400px]",
        cellClassName: "w-[400px] min-w-[400px]",
        render: (_value, _formatted: string, row: Conversation) => {
          const keywords = row.audience?.keywords || [];
          if (keywords.length === 0) {
            return <span className="text-sm text-neutral-300 italic">—</span>;
          }

          const { items, remaining } = truncateArray(keywords, 3);
          return (
            <div className="flex flex-wrap gap-1">
              {items.map((keyword) => (
                <Badge key={keyword} variant="gray">
                  {keyword}
                </Badge>
              ))}
              {remaining !== null && (
                <Badge variant="gray">+{remaining} more</Badge>
              )}
            </div>
          );
        },
      },
      {
        label: "Created By",
        key: "createdBy.email",
        sortable: true,
        render: (_, email: unknown) => {
          return (
            <div className="flex flex-row items-center gap-2">
              <User size={16} />
              <div>{`${email || "—"}`}</div>
            </div>
          );
        },
      },
    ],
    actions: [
      {
        id: "go-conversation",
        icon: <MessageSquareShare />,
        tooltip: "Go to Conversation",
      },
      ...(featureFlags.show_custom_insights
        ? [
            {
              id: "go-custom-insights",
              icon: <PieChart />,
              tooltip: "Go to Custom Insights",
            },
          ]
        : []),
      {
        id: "delete-conversation",
        icon: <Trash />,
        tooltip: "Delete Conversation",
      },
    ],
  };

  const totalPages = conversations.data?.numPages || 1;

  return (
    <>
      <ListViewPageLayout
        header={
          <div className="flex flex-row items-center justify-between gap-4 w-full">
            <h2 className="text-h5 sb flex flex-row items-center gap-2">
              <MessageSquareQuote />
              Custom Audiences
            </h2>
          </div>
        }
        footer={
          totalPages > 1 && (
            <SimplePagination
              totalPages={totalPages}
              currentPage={page}
              onPageChange={handlePageChange}
            />
          )
        }
      >
        <div className="my-4 px-4 flex flex-col sm:flex-row gap-2 w-full items-center justify-end [&>*:first-child]:flex-1">
          <div className="flex flex-col gap-1 flex-1">
            <label className="text-xs font-medium text-gray-600 invisible">
              Search
            </label>
            <SearchInput
              placeholder="Search audiences..."
              value={search || ""}
              onChange={(e) => setSearch(e.target.value)}
              onClear={handleSearchClear}
            />
          </div>

          <div className="flex flex-row gap-2 sm:flex-nowrap flex-wrap">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600">
                Filter by Creator
              </label>
              <Select
                className="border border-neutral-200 !rounded-md text-sm"
                placeholder="Select..."
                options={[
                  { label: "All", value: "" },
                  ...(createdByOptionsQuery.data || []).map((option) => ({
                    label: option,
                    value: option,
                  })),
                ]}
                value={[
                  { label: "All", value: "" },
                  ...(createdByOptionsQuery.data || []).map((option) => ({
                    label: option,
                    value: option,
                  })),
                ]?.find(
                  (opt) => opt.value === (filters?.["createdBy.email"] || "")
                )}
                onChange={({ value }: { value: string }) =>
                  handleCreatedByChange(value)
                }
                menu={{ width: "max-content", right: 0, left: "auto" }}
                autosize={true}
              />
            </div>
          </div>
        </div>

        <div className="m-4 lg:m-0 block lg:hidden space-y-4">
          {conversations.data?.items.map((conversation) => (
            <div
              key={conversation._id}
              className="border border-neutral-400 rounded-lg"
            >
              <div
                className="p-4 cursor-pointer"
                onClick={() =>
                  navigate(`/conversations/${conversation._id}/assistant`)
                }
              >
                <ConversationContent
                  name={conversation.name}
                  dataSource={conversation.dataSource}
                  updatedAt={conversation.updatedAt}
                  audience={conversation.audience}
                />
              </div>
              <div className="border-t border-neutral-400 p-2 flex justify-end gap-2">
                <button
                  onClick={() =>
                    handleRowAction("go-conversation", conversation)
                  }
                  className="p-2 hover:bg-neutral-50 rounded-md"
                >
                  <MessageSquareShare className="w-4 h-4" />
                </button>
                {featureFlags.show_custom_insights && (
                  <button
                    onClick={() =>
                      handleRowAction("go-custom-insights", conversation)
                    }
                    className="p-2 hover:bg-neutral-50 rounded-md"
                  >
                    <PieChart className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() =>
                    handleRowAction("delete-conversation", conversation)
                  }
                  className="p-2 hover:bg-neutral-50 rounded-md"
                >
                  <Trash className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden lg:block">
          <SimpleTable<Conversation>
            {...tableConfig}
            headerClassName="sticky top-[54px] z-10"
            loading={conversations.isLoading}
            data={conversations.data?.items}
            sortedBy={sortBy}
            onSortedByChange={handleSortByChange}
            onActionTrigger={handleRowAction}
            onRowClick={(row) =>
              navigate(`/conversations/${row._id}/assistant`)
            }
          />
        </div>
      </ListViewPageLayout>
    </>
  );
}
