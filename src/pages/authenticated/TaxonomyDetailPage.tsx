import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FolderTree,
  FolderPlus,
  Trash,
  AlertCircle,
  FolderKanban,
  SlidersHorizontal,
} from "lucide-react";
import { useState, useMemo } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import { StatusMessage } from "@/components/StatusMessage";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCrudQuery from "@/hooks/useCrudQuery";
import { API } from "@/lib/services/api";
import {
  buildHierarchyPath,
  sortNodesHierarchically,
} from "@/lib/taxonomyUtils";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode, Taxonomy } from "@/models/Taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyAudienceModal from "./NewTaxonomyAudienceModal";
import NewTaxonomyFolderModal from "./NewTaxonomyFolderModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

export function TaxonomyDetailPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();

  const { id } = useParams<{ id: string }>();

  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>({
    key: "name",
    direction: "asc",
  });

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const taxonomyQuery = useCrudQuery<Taxonomy>("taxonomies");
  const taxonomy = useMemo(() => {
    return taxonomyQuery.query.data?.items.find((t) => t._id === id);
  }, [taxonomyQuery.query.data?.items, id]);

  const sortedNodes = useMemo(() => {
    if (!taxonomy?.nodes) return [];
    const nodes = Object.values(taxonomy.nodes);
    return sortNodesHierarchically(nodes);
  }, [taxonomy?.nodes]);

  const columns: Column<TaxonomyNode>[] = [
    {
      key: "name",
      label: "Name",
      sortable: false,
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_, __, row: TaxonomyNode) => {
        const hierarchyPath = buildHierarchyPath(row, taxonomy?.nodes || {});
        return (
          <div className="flex flex-row items-center gap-2">
            {row.type === "folder" ? (
              <FolderKanban size={16} className="text-neutral-200" />
            ) : (
              <SlidersHorizontal size={16} className="text-neutral-200" />
            )}
            <div>{hierarchyPath}</div>
          </div>
        );
      },
    },
  ];

  const paginatedNodes = useMemo(() => {
    const startIndex = (page - 1) * ROWS_PER_PAGE;
    const endIndex = startIndex + ROWS_PER_PAGE;
    return sortedNodes.slice(startIndex, endIndex);
  }, [sortedNodes, page]);

  const totalPages = Math.ceil(sortedNodes.length / ROWS_PER_PAGE);

  const deleteNodeMutation = useMutation({
    mutationFn: ({
      taxonomyId,
      nodeId,
    }: {
      taxonomyId: string;
      nodeId: number;
    }) => API.deleteTaxonomyNode(taxonomyId, nodeId),
    onError: (
      error: { response: { data: { message: string } } } | { message: string }
    ) => {
      const errorMessage =
        "response" in error
          ? error.response.data.message
          : "message" in error
            ? error.message
            : "An unexpected error occurred";
      toast.error(`Failed to delete node: ${errorMessage}`);
    },
    onSuccess: () => {
      toast.success("Node deleted successfully");
      queryClient.invalidateQueries({
        queryKey: ["taxonomies"],
      });
    },
  });

  if (!id) {
    return (
      <TaxonomyLayout>
        <StatusMessage
          variant="error"
          icon={AlertCircle}
          title="Invalid Taxonomy ID"
          description="The taxonomy ID is missing or invalid."
        />
      </TaxonomyLayout>
    );
  }

  const handleFolderCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
  };

  const handleAudienceCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
  };

  const nodeActions = isAdmin
    ? [
        {
          id: "delete",
          icon: <Trash />,
          tooltip: "Delete Node",
        },
      ]
    : undefined;

  const handleNodeActions = async (actionId: string, node: TaxonomyNode) => {
    if (actionId === "delete") {
      const nodeTypeText = node.type === "folder" ? "folder" : "audience";
      confirm({
        title: `Delete ${nodeTypeText.charAt(0).toUpperCase() + nodeTypeText.slice(1)}`,
        description: `You are about to delete the ${nodeTypeText} "${node.name}".
This action is irreversible and will permanently remove this ${nodeTypeText} from the taxonomy.
Are you sure you want to proceed?`,
        onConfirm: async () => {
          try {
            await deleteNodeMutation.mutateAsync({
              taxonomyId: taxonomy!._id,
              nodeId: node.id,
            });
          } catch (error) {
            console.error("Failed to delete node:", error);
          }
        },
      });
    }
  };

  const nodesQuery = {
    data: {
      items: paginatedNodes,
      count: sortedNodes.length,
      numPages: totalPages,
    },
    isLoading: false,
    isError: false,
  };

  function handleSortByChange(newSortBy: SortBy) {
    setSortBy(newSortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  if (taxonomyQuery.query.isError) {
    return (
      <TaxonomyLayout>
        <StatusMessage
          variant="error"
          icon={AlertCircle}
          title="Error Loading Taxonomy"
          description={
            taxonomyQuery.query.error?.message ||
            "An error occurred while fetching the taxonomy. Please refresh the page or contact support if the issue persists."
          }
        />
      </TaxonomyLayout>
    );
  }

  if (!taxonomy) {
    return (
      <TaxonomyLayout>
        <StatusMessage
          variant="warning"
          icon={FolderTree}
          title="Taxonomy Not Found"
          description="The requested taxonomy could not be found."
        />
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
              <div className="flex flex-row items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsNewFolderModalOpen(true)}
                >
                  <FolderPlus size={16} className="mr-1" />
                  Create Folder
                </Button>
                <Button
                  variant="default"
                  onClick={() => setIsNewAudienceModalOpen(true)}
                >
                  Create Audience
                </Button>
              </div>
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
            actions={nodeActions}
            onActionTrigger={handleNodeActions}
          />
        ) : (
          <StatusMessage
            variant="info"
            icon={FolderTree}
            title="No Nodes Yet"
            description="This taxonomy doesn't have any nodes yet. Add some folders or conversations to get started."
          />
        )}
      </TaxonomyLayout>

      <NewTaxonomyAudienceModal
        open={isNewAudienceModalOpen}
        onOpenChange={setIsNewAudienceModalOpen}
        currentTaxonomy={taxonomy}
        onAudienceCreated={handleAudienceCreated}
      />

      <NewTaxonomyFolderModal
        open={isNewFolderModalOpen}
        onOpenChange={setIsNewFolderModalOpen}
        currentTaxonomy={taxonomy}
        onFolderCreated={handleFolderCreated}
      />
    </>
  );
}
