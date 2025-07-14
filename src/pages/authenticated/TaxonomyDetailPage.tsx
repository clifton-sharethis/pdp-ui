import { Folder, MessageCircle, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { useParams } from "react-router";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import Button from "@/components/ui/ShadcnButton";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyNode } from "@/models/Taxonomy";
import { useTaxonomyById } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyAudienceModal from "./NewTaxonomyAudienceModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

function buildHierarchyPath(
  node: TaxonomyNode,
  allNodes: Record<string, TaxonomyNode>
): string {
  const path: string[] = [];
  let currentNode = node;

  while (currentNode) {
    path.unshift(currentNode.name);

    if (currentNode.parentId === 0) {
      break;
    }

    const parentNode = Object.values(allNodes).find(
      (n) => n.id === currentNode.parentId
    );
    if (!parentNode) {
      break;
    }
    currentNode = parentNode;
  }

  return path.join(" > ");
}

function sortNodesHierarchically(nodes: TaxonomyNode[]): TaxonomyNode[] {
  const nodeMap = new Map<number, TaxonomyNode>();
  const children = new Map<number, TaxonomyNode[]>();

  nodes.forEach((node) => {
    nodeMap.set(node.id, node);
    if (!children.has(node.parentId)) {
      children.set(node.parentId, []);
    }
    children.get(node.parentId)!.push(node);
  });

  children.forEach((childArray) => {
    childArray.sort((a, b) => a.name.localeCompare(b.name));
  });

  function buildHierarchy(parentId: number): TaxonomyNode[] {
    const result: TaxonomyNode[] = [];
    const childNodes = children.get(parentId) || [];

    childNodes.forEach((child) => {
      result.push(child);
      result.push(...buildHierarchy(child.id));
    });

    return result;
  }

  return buildHierarchy(0);
}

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
    {
      key: "type",
      label: "Type",
      sortable: true,
      render: (_, __, row: TaxonomyNode) => {
        return (
          <div className="flex flex-row items-center gap-2">
            <div className="capitalize">{row.type}</div>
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

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;

  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>({
    key: "name",
    direction: "asc",
  });

  const sortedNodes = useMemo(() => {
    if (!taxonomy?.nodes) return [];
    const nodes = Object.values(taxonomy.nodes);

    let sortedNodes = sortNodesHierarchically(nodes);
    if (sortBy.key === "type") {
      const folders = sortedNodes.filter((node) => node.type === "folder");
      const conversations = sortedNodes.filter(
        (node) => node.type === "conversation"
      );

      if (sortBy.direction === "asc") {
        sortedNodes = [...conversations, ...folders];
      } else {
        sortedNodes = [...folders, ...conversations];
      }
    }

    return sortedNodes;
  }, [taxonomy?.nodes, sortBy]);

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
