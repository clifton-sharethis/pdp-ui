import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  FolderTree,
  FolderPlus,
  Trash,
  AlertCircle,
  SlidersHorizontal,
  Edit2,
  Search,
  CopyPlus,
  ChevronRight,
  Folder,
  PackageCheck,
  Archive,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import slugify from "slugify";
import { toast } from "sonner";

import { SearchInput } from "@/components/SearchInput";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import { StatusMessage } from "@/components/StatusMessage";
import TaxonomyNodeCloneModal from "@/components/TaxonomyNodeCloneModal";
import TaxonomyNodeDeliveryDialog from "@/components/TaxonomyNodeDeliveryDialog";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { buildHierarchyPath, flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import TaxonomyAudienceModal from "./TaxonomyAudienceModal";
import { TaxonomyBulkArchiveDialog } from "./TaxonomyBulkArchiveDialog";
import { TaxonomyDeletionDialog } from "./TaxonomyDeletionDialog";
import TaxonomyFolderModal from "./TaxonomyFolderModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

export function TaxonomyDetailPage() {
  const queryClient = useQueryClient();

  const { id, "*": folderPath } = useParams<{ id: string; "*": string }>();
  const navigate = useNavigate();

  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [editNode, setEditNode] = useState<TaxonomyNode | null>(null);
  const [nodeToClone, setNodeToClone] = useState<TaxonomyNode | null>(null);
  const [nodeToDeliver, setNodeToDeliver] = useState<TaxonomyNode | null>(null);
  const [nodeToDelete, setNodeToDelete] = useState<TaxonomyNode | null>(null);
  const [nodeToArchive, setNodeToArchive] = useState<TaxonomyNode | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkArchiveDialogOpen, setIsBulkArchiveDialogOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortBy>({
    key: "name",
    direction: "asc",
  });

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const generateSlug = (name: string): string => {
    return slugify(name, {
      lower: true,
      strict: true,
      trim: true,
    });
  };

  const generateUniqueSlug = (
    node: TaxonomyNode,
    siblings: TaxonomyNode[]
  ): string => {
    const baseSlug = generateSlug(node.name);

    const conflictingSiblings = siblings.filter(
      (s) =>
        s.id !== node.id &&
        s.type === "folder" &&
        generateSlug(s.name) === baseSlug
    );

    if (conflictingSiblings.length === 0) return baseSlug;

    const folderSiblings = siblings
      .filter((s) => s.type === "folder" && generateSlug(s.name) === baseSlug)
      .sort((a, b) => a.id - b.id);

    const nodeIndex = folderSiblings.findIndex((s) => s.id === node.id);
    return nodeIndex > 0 ? `${baseSlug}-${nodeIndex + 1}` : baseSlug;
  };

  const buildSlugPath = (
    nodeId: number,
    nodes: Record<string, TaxonomyNode>
  ): string[] => {
    const path: string[] = [];
    let current = nodes[nodeId.toString()];

    while (current && current.parentId !== 0) {
      const parent = nodes[current.parentId.toString()];
      const siblings = parent
        ? Object.values(nodes).filter((n) => n.parentId === parent.id)
        : [];

      if (current.type === "folder") {
        path.unshift(generateUniqueSlug(current, siblings));
      }
      current = nodes[current.parentId.toString()];
    }

    if (current && current.type === "folder" && current.parentId === 0) {
      const rootSiblings = Object.values(nodes).filter((n) => n.parentId === 0);
      path.unshift(generateUniqueSlug(current, rootSiblings));
    }

    return path;
  };

  useEffect(() => {
    setPage(1);
  }, [search]);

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

  const currentFolderId = useMemo(() => {
    if (!folderPath || !taxonomyTree) return null;

    const slugs = folderPath.split("/").filter(Boolean);
    if (slugs.length === 0) return null;

    let currentLevel: TreeNode[] = taxonomyTree;
    let resolvedId: number | null = null;

    for (const slug of slugs) {
      const matchingFolder = currentLevel.find((node) => {
        if (node.type !== "folder") return false;
        const siblings = currentLevel.filter((n) => n.type === "folder");
        return (
          generateUniqueSlug(
            node as TaxonomyNode,
            siblings as TaxonomyNode[]
          ) === slug
        );
      });

      if (!matchingFolder) return null; // Invalid path

      resolvedId = matchingFolder.id;
      currentLevel = matchingFolder.children || [];
    }

    return resolvedId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderPath, taxonomyTree]);

  // Redirect invalid paths to taxonomy root
  useEffect(() => {
    if (folderPath && currentFolderId === null && taxonomyTree) {
      // Invalid path, redirect to taxonomy root
      navigate(`/taxonomy-management/${id}`, { replace: true });
    }
  }, [folderPath, currentFolderId, taxonomyTree, id, navigate]);

  // Helper function to build breadcrumb path
  const buildBreadcrumbPath = useMemo(() => {
    if (!taxonomyTree || currentFolderId === null) return [];

    const { nodes: flatNodes } = flattenTreeToNodes(taxonomyTree);
    const currentFolder = flatNodes[currentFolderId.toString()];

    if (!currentFolder) return [];

    const path: TaxonomyNode[] = [];
    let current = currentFolder;

    while (current && current.parentId !== 0) {
      path.unshift(current);
      const parent = flatNodes[current.parentId.toString()];
      current = parent;
    }

    if (current && current.parentId === 0) {
      path.unshift(current);
    }

    return path;
  }, [taxonomyTree, currentFolderId]);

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
        const isClickable =
          (row.type === "conversation" && row.conversationId) ||
          row.type === "folder";

        return (
          <div className="flex flex-row items-center gap-2 w-full">
            {row.type === "folder" ? (
              <Folder size={16} className="text-neutral-200" />
            ) : (
              <SlidersHorizontal size={16} className="text-neutral-200" />
            )}
            <div className={isClickable ? "group-hover/row:underline" : ""}>
              {hierarchyPath}
            </div>
            {isClickable && (
              <ChevronRight size={18} className="text-gray-900" />
            )}
          </div>
        );
      },
    },
    {
      key: "createdBy",
      label: "Created By",
      sortable: false,
      headClassName: "w-48",
      cellClassName: "w-48",
      render: (value: any) => value?.email || "—",
    },
    {
      key: "updatedAt",
      label: "Updated At",
      sortable: false,
      headClassName: "w-48",
      cellClassName: "w-48",
      format: (value: any) => {
        if (!value) return "—";
        return dayjs(value).format("YYYY-MM-DD");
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
    } else {
      if (currentFolderId !== null) {
        const currentFolder = flatNodes[currentFolderId.toString()];
        if (currentFolder) {
          nodes = nodes.filter((node) => {
            if (node.id === currentFolderId) {
              return false;
            }

            let current = node;
            while (current && current.id !== currentFolderId) {
              if (current.parentId === 0) break;
              current = flatNodes[current.parentId.toString()];
            }
            return current && current.id === currentFolderId;
          });
        }
      }
    }

    const startIndex = (page - 1) * ROWS_PER_PAGE;
    const endIndex = startIndex + ROWS_PER_PAGE;
    const paginatedNodes = nodes.slice(startIndex, endIndex);

    return {
      items: paginatedNodes,
      count: nodes.length,
      numPages: Math.ceil(nodes.length / ROWS_PER_PAGE),
    };
  }, [taxonomy, taxonomyTree, search, page, currentFolderId]);

  const nodes = {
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

  const totalPages = nodes.query.data?.numPages || 0;

  const handleFolderCreate = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomy"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-tree"] });
    setEditNode(null);
  };

  const handleAudienceCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomy"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-tree"] });
    setEditNode(null);
  };

  const handleCloneSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomy"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy-tree"] });
    const nodeType =
      nodeToClone?.type === "folder" ? "Taxonomy Folder" : "Taxonomy Audience";
    setNodeToClone(null);
    toast.success(`${nodeType} cloned successfully`);
  };

  const handleDeliverySuccess = () => {
    if (isPublicTaxonomy) {
      queryClient.invalidateQueries({ queryKey: ["public-taxonomies"] });
    }
    setNodeToDeliver(null);
    toast.success("Audiences delivered successfully");
  };

  const handleBulkArchiveSuccess = () => {
    if (isPublicTaxonomy) {
      queryClient.invalidateQueries({ queryKey: ["public-taxonomies"] });
    }
    setNodeToArchive(null);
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

  const hasConversationDescendants = useMemo(() => {
    return (
      folderId: number,
      flatNodes: Record<string, TaxonomyNode>
    ): boolean => {
      const checkDescendants = (nodeId: number): boolean => {
        const node = flatNodes[nodeId.toString()];
        if (!node) return false;

        if (node.type === "conversation") return true;

        if (node.type === "folder") {
          for (const childNode of Object.values(flatNodes)) {
            if (childNode.parentId === nodeId) {
              if (checkDescendants(childNode.id)) return true;
            }
          }
        }

        return false;
      };

      return checkDescendants(folderId);
    };
  }, []);

  const nodeActions = useMemo(() => {
    if (!isAdmin) return undefined;

    const cloneAction = {
      id: "clone",
      icon: <CopyPlus />,
      tooltip: (node: TaxonomyNode) =>
        node.type === "folder"
          ? "Clone Taxonomy Folder"
          : "Clone Taxonomy Audience",
      hidden: (node: TaxonomyNode) => {
        return (
          node.type === "folder" &&
          !!taxonomyTree &&
          !hasConversationDescendants(
            node.id,
            flattenTreeToNodes(taxonomyTree).nodes
          )
        );
      },
    };

    const deliveryAction = {
      id: "delivery",
      icon: <PackageCheck />,
      tooltip: (node: TaxonomyNode) =>
        node.type === "folder"
          ? "Deliver Taxonomy Folder"
          : "Deliver Taxonomy Audience",
      hidden: (node: TaxonomyNode) => {
        return (
          node.type === "folder" &&
          !!taxonomyTree &&
          !hasConversationDescendants(
            node.id,
            flattenTreeToNodes(taxonomyTree).nodes
          )
        );
      },
    };

    const bulkArchiveAction = {
      id: "bulk-archive",
      icon: <Archive />,
      tooltip: (node: TaxonomyNode) =>
        node.type === "folder"
          ? "Archive Taxonomy Folder Delivery"
          : "Archive Taxonomy Audience Delivery",
      hidden: (node: TaxonomyNode) => {
        return (
          node.type === "folder" &&
          !!taxonomyTree &&
          !hasConversationDescendants(
            node.id,
            flattenTreeToNodes(taxonomyTree).nodes
          )
        );
      },
    };

    if (isPublicTaxonomy) {
      return [cloneAction, deliveryAction];
    }

    return [
      {
        id: "edit",
        icon: <Edit2 />,
        tooltip: (node: TaxonomyNode) =>
          node.type === "folder"
            ? "Edit Taxonomy Folder"
            : "Edit Taxonomy Audience",
      },
      {
        id: "delete",
        icon: <Trash />,
        tooltip: (node: TaxonomyNode) =>
          node.type === "folder"
            ? "Delete Taxonomy Folder"
            : "Delete Taxonomy Audience",
      },
      cloneAction,
      deliveryAction,
      bulkArchiveAction,
    ];
  }, [isAdmin, isPublicTaxonomy, taxonomyTree, hasConversationDescendants]);

  const handleNodeActions = async (actionId: string, node: TaxonomyNode) => {
    if (actionId === "edit") {
      setEditNode(node);
      if (node.type === "folder") {
        setIsNewFolderModalOpen(true);
      } else {
        setIsNewAudienceModalOpen(true);
      }
    } else if (actionId === "delete") {
      setNodeToDelete(node);
      setIsDeleteDialogOpen(true);
    } else if (actionId === "clone") {
      setNodeToClone(node);
      setIsCloneModalOpen(true);
    } else if (actionId === "delivery") {
      setNodeToDeliver(node);
      setIsDeliveryModalOpen(true);
    } else if (actionId === "bulk-archive") {
      setNodeToArchive(node);
      setIsBulkArchiveDialogOpen(true);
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

  if (nodes.query.isFetched && !taxonomy) {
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
            <div className="flex flex-col gap-1">
              {buildBreadcrumbPath.length > 0 ? (
                <nav className="flex items-center text-sm text-gray-900">
                  <button
                    onClick={() => {
                      setSearch("");
                      navigate(`/taxonomy-management/${id}`);
                    }}
                    className="flex items-center gap-1 transition-colors duration-150 group"
                  >
                    <span className="group-hover:underline">
                      {taxonomy?.name}
                    </span>
                    <ChevronRight size={18} className="text-gray-900" />
                  </button>
                  {buildBreadcrumbPath.map((folder, index) => (
                    <div key={folder.id} className="flex items-center">
                      <button
                        onClick={() => {
                          if (index < buildBreadcrumbPath.length - 1) {
                            setSearch("");
                            const { nodes } = flattenTreeToNodes(taxonomyTree!);
                            const slugPath = buildSlugPath(folder.id, nodes);
                            navigate(
                              `/taxonomy-management/${id}/${slugPath.join("/")}`
                            );
                          }
                        }}
                        className={`flex items-center gap-1 transition-colors duration-150 ${
                          index === buildBreadcrumbPath.length - 1
                            ? "font-medium text-gray-900 cursor-default"
                            : "group"
                        }`}
                        disabled={index === buildBreadcrumbPath.length - 1}
                      >
                        <span
                          className={
                            index === buildBreadcrumbPath.length - 1
                              ? ""
                              : "group-hover:underline"
                          }
                        >
                          {folder.name}
                        </span>
                        {index < buildBreadcrumbPath.length - 1 && (
                          <ChevronRight size={18} className="text-gray-900" />
                        )}
                      </button>
                    </div>
                  ))}
                </nav>
              ) : (
                <span className="text-sm text-gray-900">{taxonomy?.name}</span>
              )}
            </div>
            <div className="flex flex-row items-center gap-4">
              <SearchInput
                className="w-64"
                placeholder="Search items..."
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
                      nodes.query.isFetched === false ||
                      (currentFolderId === null && !nodes.query.data?.count)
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
        {nodes.query.isFetched && nodes.query.data?.count === 0 ? (
          search ? (
            <StatusMessage
              variant="info"
              icon={Search}
              title="No Items Found"
              description={`No items match your search "${search}". Try adjusting your search terms.`}
            />
          ) : (
            <StatusMessage
              variant="info"
              icon={FolderTree}
              title="No Audience Yet"
              description="There is currently no audience available — please create a new folder or audience to begin populating this page."
            />
          )
        ) : (
          <SimpleTable<TaxonomyNode>
            headerClassName="sticky top-[54px] z-10"
            loading={nodes.query.isLoading}
            loadingSkeletonCount={ROWS_PER_PAGE}
            error={
              nodes.query.isError
                ? "An error occurred while fetching taxonomy items"
                : undefined
            }
            data={nodes.query.data?.items}
            sortedBy={sortBy}
            columns={columns}
            onSortedByChange={handleSortByChange}
            onRowClick={(row) => {
              const isConversationClickable =
                row.type === "conversation" && row.conversationId;
              const isFolderClickable = row.type === "folder";

              if (isConversationClickable) {
                navigate(
                  `/taxonomy-management/${id}/audience/${row.id}/custom-insights`,
                  {
                    state: {
                      fromTaxonomyFolder: !!currentFolderId,
                      folderPath: folderPath,
                    },
                  }
                );
              } else if (isFolderClickable) {
                setSearch("");
                setPage(1);

                const { nodes } = flattenTreeToNodes(taxonomyTree!);
                const slugPath = buildSlugPath(row.id, nodes);
                navigate(`/taxonomy-management/${id}/${slugPath.join("/")}`);
              }
            }}
            actions={nodeActions}
            onActionTrigger={handleNodeActions}
          />
        )}
      </TaxonomyLayout>

      {taxonomy && (
        <>
          <TaxonomyAudienceModal
            open={isNewAudienceModalOpen}
            onOpenChange={handleAudienceModalClose}
            taxonomy={taxonomy}
            onAudienceCreate={handleAudienceCreated}
            editNode={editNode}
            currentFolderId={currentFolderId}
          />

          <TaxonomyFolderModal
            open={isNewFolderModalOpen}
            onOpenChange={handleFolderModalClose}
            taxonomy={taxonomy}
            onFolderCreate={handleFolderCreate}
            editNode={editNode}
            currentFolderId={currentFolderId}
          />
        </>
      )}

      {nodeToClone && id && (
        <TaxonomyNodeCloneModal
          open={isCloneModalOpen}
          onOpenChange={setIsCloneModalOpen}
          sourceNodeId={nodeToClone.id.toString()}
          sourceTaxonomyId={id}
          sourceNodeType={nodeToClone.type}
          onSuccess={handleCloneSuccess}
        />
      )}

      {nodeToDeliver && id && taxonomyTree && (
        <TaxonomyNodeDeliveryDialog
          open={isDeliveryModalOpen}
          onOpenChange={setIsDeliveryModalOpen}
          nodeId={nodeToDeliver.id.toString()}
          taxonomyId={id}
          sourceTreeNodes={taxonomyTree}
          onSuccess={handleDeliverySuccess}
        />
      )}

      {nodeToDelete && taxonomy && (
        <TaxonomyDeletionDialog
          open={isDeleteDialogOpen}
          onOpenChange={(open) => {
            setIsDeleteDialogOpen(open);
            if (!open) {
              setNodeToDelete(null);
            }
          }}
          taxonomy={taxonomy}
          nodeId={nodeToDelete.id}
          nodeType={nodeToDelete.type}
          onDeleted={() => {
            queryClient.invalidateQueries({
              queryKey: ["taxonomy"],
            });
            queryClient.invalidateQueries({
              queryKey: ["taxonomy-tree"],
            });
            setNodeToDelete(null);
          }}
        />
      )}

      {nodeToArchive && taxonomy && (
        <TaxonomyBulkArchiveDialog
          open={isBulkArchiveDialogOpen}
          onOpenChange={(open) => {
            setIsBulkArchiveDialogOpen(open);
            if (!open) {
              setNodeToArchive(null);
            }
          }}
          taxonomy={taxonomy}
          nodeId={nodeToArchive.id}
          nodeType={nodeToArchive.type}
          onArchived={handleBulkArchiveSuccess}
        />
      )}
    </>
  );
}
