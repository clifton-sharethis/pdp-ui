import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Folder, MessageCircle, FolderTree, FolderPlus, Trash } from "lucide-react";
import { useState, useMemo } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";
import {
  buildHierarchyPath,
  sortNodesHierarchically,
} from "@/lib/taxonomyUtils";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode } from "@/models/Taxonomy";
import { useTaxonomyById } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyAudienceModal from "./NewTaxonomyAudienceModal";
import NewTaxonomyFolderModal from "./NewTaxonomyFolderModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

function createColumns(
  allNodes: Record<string, TaxonomyNode>
): Column<TaxonomyNode>[] {
  return [
    {
      key: "name",
      label: "Name",
      sortable: false,
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_, __, row: TaxonomyNode) => {
        const hierarchyPath = buildHierarchyPath(row, allNodes);
        return (
          <div className="flex flex-row items-center gap-2">
            {row.type === "folder" ? (
              <Folder size={16} />
            ) : (
              <MessageCircle size={16} />
            )}
            <div>{hierarchyPath}</div>
          </div>
        );
      },
    },
  ];
}

export function TaxonomyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taxonomy = useTaxonomyById(id!);
  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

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

  const deleteNodeMutation = useMutation({
    mutationFn: ({ taxonomyId, nodeId }: { taxonomyId: string; nodeId: number }) => 
      API.deleteTaxonomyNode(taxonomyId, nodeId),
    onError: () => {
      toast.error("Failed to delete node, please try again.");
    },
    onSuccess: () => {
      toast.success("Node deleted successfully");
      queryClient.invalidateQueries({
        queryKey: ["taxonomies"],
      });
    },
  });

  const handleNodeActions = async (actionId: string, node: TaxonomyNode) => {
    if (actionId === "delete") {
      const nodeTypeText = node.type === "folder" ? "folder" : "audience";
      confirm({
        title: `Delete ${nodeTypeText.charAt(0).toUpperCase() + nodeTypeText.slice(1)}`,
        description: `You are about to delete the ${nodeTypeText} "${node.name}".
This action is irreversible and will permanently remove this ${nodeTypeText} from the taxonomy.
Are you sure you want to proceed?`,
        onConfirm: async () => {
          await deleteNodeMutation.mutateAsync({
            taxonomyId: taxonomy!._id,
            nodeId: node.id,
          });
        },
      });
    }
  };

  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>({
    key: "name",
    direction: "asc",
  });

  const sortedNodes = useMemo(() => {
    if (!taxonomy?.nodes) return [];
    const nodes = Object.values(taxonomy.nodes);
    return sortNodesHierarchically(nodes);
  }, [taxonomy?.nodes]);

  const columns = useMemo(() => {
    return createColumns(taxonomy?.nodes || {});
  }, [taxonomy?.nodes]);

  const paginatedNodes = useMemo(() => {
    const startIndex = (page - 1) * ROWS_PER_PAGE;
    const endIndex = startIndex + ROWS_PER_PAGE;
    return sortedNodes.slice(startIndex, endIndex);
  }, [sortedNodes, page]);

  const totalPages = Math.ceil(sortedNodes.length / ROWS_PER_PAGE);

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
          <div className="w-full h-full flex flex-col gap-2 items-center justify-center">
            <div className="border-2 border-royal-100 border-dashed rounded-full p-2 text-royal-50">
              <div className="border-2 border-royal-100 border-double rounded-full p-6 bg-neutral-600">
                <FolderTree size={32} />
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
