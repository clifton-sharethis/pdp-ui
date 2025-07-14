import { Folder, MessageCircle, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { useParams } from "react-router";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import Button from "@/components/ui/ShadcnButton";
import useInMemoryCrudQuery from "@/hooks/useInMemoryCrudQuery";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode } from "@/models/Taxonomy";
import { useTaxonomyById } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyAudienceModal from "./NewTaxonomyAudienceModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

const columns: Column<TaxonomyNode>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    key: "type",
    label: "Type",
    sortable: true,
    render: (_, __, row: TaxonomyNode) => {
      return (
        <div className="flex flex-row items-center gap-2">
          {row.type === "folder" ? (
            <Folder size={16} />
          ) : (
            <MessageCircle size={16} />
          )}
          <div className="capitalize">{row.type}</div>
        </div>
      );
    },
  },
  {
    key: "parentId",
    label: "Parent ID",
    sortable: true,
    render: (_, __, row: TaxonomyNode) => {
      return row.parentId === 0 ? "Root" : row.parentId.toString();
    },
  },
  {
    key: "conversationId",
    label: "Conversation ID",
    sortable: false,
    render: (_, __, row: TaxonomyNode) => {
      return row.conversationId || "-";
    },
  },
];

export function TaxonomyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taxonomy = useTaxonomyById(id!);
  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const nodesArray = useMemo(() => {
    if (!taxonomy?.nodes) return [];
    return Object.values(taxonomy.nodes);
  }, [taxonomy?.nodes]);

  const {
    query: nodesQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
  } = useInMemoryCrudQuery<TaxonomyNode>(
    nodesArray,
    {
      sortBy: { key: "name", direction: "asc" },
      page: 1,
    },
    {
      queryKey: ["taxonomy-nodes", id],
    }
  );

  const totalPages = nodesQuery.data?.numPages || 1;

  function handleSortByChange(newSortBy: SortBy) {
    setSortBy(newSortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  if (!taxonomy) {
    return (
      <TaxonomyLayout>
        <div className="text-center py-8">
          <p>The requested taxonomy could not be found.</p>
        </div>
      </TaxonomyLayout>
    );
  }

  return (
    <>
      <TaxonomyLayout
        header={
          <div className="flex flex-row items-center justify-between gap-4 w-full">
            <h2 className="text-h5">&gt; {taxonomy.name}</h2>
            {isAdmin && (
              <Button
                variant="default"
                onClick={() => setIsNewAudienceModalOpen(true)}
              >
                Create Audience
              </Button>
            )}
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
        {nodesQuery.data?.items?.length ? (
          <SimpleTable<TaxonomyNode>
            headerClassName="sticky top-[54px] z-10"
            loading={nodesQuery.isLoading}
            loadingSkeletonCount={ROWS_PER_PAGE}
            error={
              nodesQuery.isError
                ? "An error occurred while fetching taxonomy nodes"
                : undefined
            }
            data={nodesQuery.data?.items}
            sortedBy={sortBy}
            columns={columns}
            onSortedByChange={handleSortByChange}
          />
        ) : (
          <div className="w-full h-full flex flex-col gap-2 items-center justify-center">
            <div className="border-2 border-royal-100 border-dashed rounded-full p-2 text-royal-50">
              <div className="border-2 border-royal-100 border-double rounded-full p-6 bg-neutral-600">
                <Search size={32} />
              </div>
            </div>
            <h3 className="text-h3">No Nodes Yet</h3>
            <p className="text-p">
              This taxonomy doesn't have any nodes yet. Add some folders or
              conversations to get started.
            </p>
          </div>
        )}
      </TaxonomyLayout>

      <NewTaxonomyAudienceModal
        open={isNewAudienceModalOpen}
        onOpenChange={setIsNewAudienceModalOpen}
        currentTaxonomy={taxonomy}
      />
    </>
  );
}
