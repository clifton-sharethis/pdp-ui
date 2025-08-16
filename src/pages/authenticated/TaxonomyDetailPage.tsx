import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FolderTree,
  FolderPlus,
  Trash,
  AlertCircle,
  FolderKanban,
  SlidersHorizontal,
  Edit2,
  Search,
  CopyPlus,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router";
import { toast } from "sonner";

import { SearchInput } from "@/components/SearchInput";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import { StatusMessage } from "@/components/StatusMessage";
import TaxonomyNodeCloneModal from "@/components/TaxonomyNodeCloneModal";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";
import { buildHierarchyPath, flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode } from "@/models/Taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import TaxonomyAudienceModal from "./TaxonomyAudienceModal";
import TaxonomyFolderModal from "./TaxonomyFolderModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

export function TaxonomyDetailPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();

  const { id } = useParams<{ id: string }>();

  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [editNode, setEditNode] = useState<TaxonomyNode | null>(null);
  const [nodeToClone, setNodeToClone] = useState<TaxonomyNode | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortBy>({
    key: "name",
    direction: "asc",
  });

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  useEffect(
    function resetPage() {
      setPage(1);
    },
    [search]
  );

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
    retry: false,
  });

  const publicTaxonomy = publicTaxonomiesQuery.data?.find((t) => t._id === id);
  const isPublicTaxonomy = !!publicTaxonomy;

  const taxonomyQuery = useQuery({
    queryKey: ["taxonomy", id],
    queryFn: () => API.getTaxonomy(id!),
    enabled: !!id && !isPublicTaxonomy,
    retry: false,
  });

  const taxonomyTreeQuery = useQuery({
    queryKey: ["taxonomy-tree", id],
    queryFn: () => API.getTaxonomyTree(id!),
    enabled: !!id,
    retry: false,
  });

  const taxonomy = isPublicTaxonomy ? publicTaxonomy : taxonomyQuery.data;
  const taxonomyTree = taxonomyTreeQuery.data;

  const columns: Column<TaxonomyNode>[] = [
    {
      key: "name",
      label: "Name",
      sortable: false,
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_, __, row: TaxonomyNode) => {
        const flatNodes = taxonomyTree
          ? flattenTreeToNodes(taxonomyTree).nodes
          : {};

        const hierarchyPath = buildHierarchyPath(row, flatNodes);
        const content = (
          <div className="flex flex-row items-center gap-2">
            {row.type === "folder" ? (
              <FolderKanban size={16} className="text-neutral-200" />
            ) : (
              <SlidersHorizontal size={16} className="text-neutral-200" />
            )}
            <div>{hierarchyPath}</div>
          </div>
        );

        if (row.type === "conversation" && row.conversationId) {
          return (
            <Link
              to={`/taxonomy-management/${id}/audience/${row.id}/custom-insights`}
              className="hover:text-blue-600 hover:underline"
            >
              {content}
            </Link>
          );
        }

        return content;
      },
    },
  ];

  const nodesData = useMemo(() => {
    if (!taxonomyTree && !taxonomy) {
      return {
        items: [],
        count: 0,
        numPages: 0,
      };
    }

    let flatNodes: Record<string, TaxonomyNode> = {};
    let nodes: TaxonomyNode[] = [];

    if (taxonomyTree) {
      const result = flattenTreeToNodes(taxonomyTree);
      flatNodes = result.nodes;
      nodes = result.orderedNodes;
    } else {
      return {
        items: [],
        count: 0,
        numPages: 0,
      };
    }

    if (search) {
      nodes = nodes.filter((node) => {
        const hierarchyPath = buildHierarchyPath(node, flatNodes);
        return hierarchyPath.toLowerCase().includes(search.toLowerCase());
      });
    }

    const startIndex = (page - 1) * ROWS_PER_PAGE;
    const endIndex = startIndex + ROWS_PER_PAGE;
    const paginatedNodes = nodes.slice(startIndex, endIndex);

    return {
      items: paginatedNodes,
      count: nodes.length,
      numPages: Math.ceil(nodes.length / ROWS_PER_PAGE),
    };
  }, [taxonomy, taxonomyTree, search, page]);

  const nodesQuery = {
    query: {
      data: nodesData,
      isLoading:
        publicTaxonomiesQuery.isLoading ||
        taxonomyTreeQuery.isLoading ||
        (!isPublicTaxonomy && taxonomyQuery.isLoading),
      isError:
        publicTaxonomiesQuery.isError ||
        taxonomyTreeQuery.isError ||
        (!isPublicTaxonomy && taxonomyQuery.isError),
      isFetched:
        publicTaxonomiesQuery.isFetched &&
        taxonomyTreeQuery.isFetched &&
        (isPublicTaxonomy || taxonomyQuery.isFetched),
      error:
        publicTaxonomiesQuery.error ||
        taxonomyTreeQuery.error ||
        (!isPublicTaxonomy && taxonomyQuery.error),
    },
  };

  const totalPages = nodesQuery.query.data?.numPages || 0;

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
      queryClient.invalidateQueries({
        queryKey: ["taxonomy-detail"],
      });
    },
  });

  const handleFolderCreate = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-detail"] });
    setEditNode(null);
  };

  const handleAudienceCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-detail"] });
    setEditNode(null);
  };

  const handleCloneSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-detail"] });
    setNodeToClone(null);
    toast.success("Node cloned successfully");
  };

  const handleFolderModalClose = (open: boolean) => {
    setIsNewFolderModalOpen(open);
    if (!open) {
      setEditNode(null);
    }
  };

  const handleAudienceModalClose = (open: boolean) => {
    setIsNewAudienceModalOpen(open);
    if (!open) {
      setEditNode(null);
    }
  };

  const nodeActions =
    isAdmin && !isPublicTaxonomy
      ? [
          {
            id: "edit",
            icon: <Edit2 />,
            tooltip: "Edit",
          },
          {
            id: "delete",
            icon: <Trash />,
            tooltip: "Delete",
          },
          { id: "clone", icon: <CopyPlus />, tooltip: "Clone" },
        ]
      : isAdmin && isPublicTaxonomy
        ? [{ id: "clone", icon: <CopyPlus />, tooltip: "Clone" }]
        : undefined;

  const handleNodeActions = async (actionId: string, node: TaxonomyNode) => {
    if (actionId === "edit") {
      setEditNode(node);
      if (node.type === "folder") {
        setIsNewFolderModalOpen(true);
      } else {
        setIsNewAudienceModalOpen(true);
      }
    } else if (actionId === "delete") {
      const nodeTypeText = node.type === "folder" ? "folder" : "audience";
      confirm({
        title: `Delete ${nodeTypeText.charAt(0).toUpperCase() + nodeTypeText.slice(1)}`,
        description: `You are about to delete the ${nodeTypeText} "${node.name}".
This action is irreversible and will permanently remove this ${nodeTypeText} from the taxonomy.
Are you sure you want to proceed?`,
        onConfirm: async () => {
          try {
            await deleteNodeMutation.mutateAsync({
              taxonomyId: id!,
              nodeId: node.id,
            });
          } catch (error) {
            console.error("Failed to delete node:", error);
          }
        },
      });
    } else if (actionId === "clone") {
      setNodeToClone(node);
      setIsCloneModalOpen(true);
    }
  };

  function handleSortByChange(newSortBy: SortBy) {
    setSortBy(newSortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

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

  if (taxonomyTreeQuery.isError) {
    return (
      <TaxonomyLayout>
        <StatusMessage
          variant="error"
          icon={AlertCircle}
          title="Error Loading Taxonomy"
          description={
            taxonomyTreeQuery.error?.message ||
            "An error occurred while fetching the taxonomy. Please refresh the page or contact support if the issue persists."
          }
        />
      </TaxonomyLayout>
    );
  }

  if (taxonomyTreeQuery.isFetched && !taxonomy) {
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
            <h2 className="text-h5">&gt; {taxonomy?.name}</h2>
            <div className="flex flex-row items-center gap-4">
              <SearchInput
                className="w-64"
                placeholder="Search nodes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClear={() => setSearch("")}
              />
              {isAdmin && !isPublicTaxonomy && (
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
                    disabled={
                      nodesQuery.query.isFetched === false ||
                      !nodesQuery.query.data?.count
                    }
                    onClick={() => setIsNewAudienceModalOpen(true)}
                  >
                    Create Audience
                  </Button>
                </div>
              )}
            </div>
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
        {nodesQuery.query.isFetched === true ? (
          nodesQuery.query.data?.count ? (
            <SimpleTable<TaxonomyNode>
              headerClassName="sticky top-[54px] z-10"
              loading={nodesQuery.query.isLoading}
              loadingSkeletonCount={ROWS_PER_PAGE}
              error={
                nodesQuery.query.isError
                  ? "An error occurred while fetching taxonomy nodes"
                  : undefined
              }
              data={nodesQuery.query.data?.items}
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
              title="No Audience Yet"
              description="There is currently no audience available — please create a new node to begin populating this page."
            />
          )
        ) : search ? (
          <StatusMessage
            variant="info"
            icon={Search}
            title="No Nodes Found"
            description={`No nodes match your search "${search}". Try adjusting your search terms.`}
          />
        ) : null}
      </TaxonomyLayout>

      {taxonomy && (
        <>
          <TaxonomyAudienceModal
            open={isNewAudienceModalOpen}
            onOpenChange={handleAudienceModalClose}
            taxonomy={taxonomy}
            onAudienceCreate={handleAudienceCreated}
            editNode={editNode}
          />

          <TaxonomyFolderModal
            open={isNewFolderModalOpen}
            onOpenChange={handleFolderModalClose}
            taxonomy={taxonomy}
            onFolderCreate={handleFolderCreate}
            editNode={editNode}
          />
        </>
      )}

      {nodeToClone && id && (
        <TaxonomyNodeCloneModal
          open={isCloneModalOpen}
          onOpenChange={setIsCloneModalOpen}
          sourceNodeId={nodeToClone.id.toString()}
          sourceTaxonomyId={id}
          onSuccess={handleCloneSuccess}
        />
      )}
    </>
  );
}
