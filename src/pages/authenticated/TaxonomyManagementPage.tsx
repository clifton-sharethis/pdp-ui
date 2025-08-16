import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  Search,
  FolderTree,
  User,
  Trash,
  AlertCircle,
  Network,
  Edit2,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { SearchInput } from "@/components/SearchInput";
import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import { StatusMessage } from "@/components/StatusMessage";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";
import { ROLE_ADMIN } from "@/models/Organization";
import { Taxonomy } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import TaxonomyLayout from "./TaxonomyLayout";
import TaxonomyModal from "./TaxonomyModal";

export const ROWS_PER_PAGE = 10;
const LOADING_SKELETON_COUNT = 3;

const columns: Column<Taxonomy>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
    render: (_, formatted: string) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <Network size={16} className="text-neutral-200" />
          <div>{formatted}</div>
        </div>
      );
    },
  },
  {
    key: "nodes",
    label: "Nodes",
    sortable: false,
    format: (value) =>
      String(Object.keys(value as Record<string, unknown>).length),
    render: (_, formatted: string) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <FolderTree size={16} />
          <div>{formatted}</div>
        </div>
      );
    },
  },
  {
    key: "createdBy.email",
    label: "Created By",
    sortable: true,
    render: (_, email: unknown) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <User size={16} />
          <div>{`${email}`}</div>
        </div>
      );
    },
  },
  {
    label: "Created At",
    key: "createdAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
  {
    label: "Updated At",
    key: "updatedAt",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
];

export function TaxonomyManagementPage() {
  const {
    query: taxonomiesQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
    search,
    setSearch,
  } = useTaxonomiesQuery();

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { currentOrganization } = useUserStore();
  const confirm = useConfirmDialog();
  const [isNewTaxonomyModalOpen, setIsNewTaxonomyModalOpen] = useState(false);
  const [editTaxonomy, setEditTaxonomy] = useState<Taxonomy | null>(null);

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["publicTaxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const filteredPublicTaxonomies = publicTaxonomiesQuery.data?.filter(
    (taxonomy) => {
      if (!search) return true;
      return taxonomy.name.toLowerCase().includes(search.toLowerCase());
    }
  );

  const hasPublicResults =
    filteredPublicTaxonomies && filteredPublicTaxonomies.length > 0;
  const hasOrganizationResults =
    taxonomiesQuery.data?.items && taxonomiesQuery.data.items.length > 0;
  const isLoading =
    publicTaxonomiesQuery.isLoading || taxonomiesQuery.isLoading;
  const hasBothEmpty = !hasPublicResults && !hasOrganizationResults;

  const handleTaxonomyCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["taxonomies"] });
    setEditTaxonomy(null);
  };

  const handleTaxonomyModalClose = (open: boolean) => {
    setIsNewTaxonomyModalOpen(open);
    if (!open) {
      setEditTaxonomy(null);
    }
  };

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;
  const totalPages = taxonomiesQuery.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  const taxonomyActions = isAdmin
    ? [
        {
          id: "edit",
          icon: <Edit2 />,
          tooltip: "Edit Taxonomy",
        },
        {
          id: "delete",
          icon: <Trash />,
          tooltip: "Delete Taxonomy",
        },
      ]
    : undefined;

  const deleteTaxonomyMutation = useMutation({
    mutationFn: (taxonomyId: string) => API.deleteTaxonomy(taxonomyId),
    onError: () => {
      toast.error("Failed to delete taxonomy");
    },
    onSuccess: () => {
      toast.success("Taxonomy deleted successfully");
      queryClient.invalidateQueries({
        queryKey: ["taxonomies"],
      });
    },
  });

  const handleTaxonomyActions = async (
    actionId: string,
    taxonomy: Taxonomy
  ) => {
    if (actionId === "edit") {
      setEditTaxonomy(taxonomy);
      setIsNewTaxonomyModalOpen(true);
    } else if (actionId === "delete") {
      confirm({
        title: "Delete Taxonomy",
        description: `You are about to delete the taxonomy "${taxonomy.name}".
This action is irreversible and will permanently remove the taxonomy and all its nodes from your account.
Are you sure you want to proceed?`,
        onConfirm: async () => {
          try {
            await deleteTaxonomyMutation.mutateAsync(taxonomy._id);
          } catch (error) {
            console.error("Failed to delete taxonomy:", error);
          }
        },
      });
    }
  };

  console.log({ items: taxonomiesQuery.data?.items });

  return (
    <>
      <TaxonomyLayout
        header={
          <div className="flex items-center gap-4">
            <SearchInput
              value={search || ""}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search taxonomies..."
              className="w-64"
            />
            {isAdmin && (
              <Button
                variant="default"
                onClick={() => setIsNewTaxonomyModalOpen(true)}
              >
                Create Taxonomy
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
        {(publicTaxonomiesQuery.isLoading ||
          (filteredPublicTaxonomies &&
            filteredPublicTaxonomies.length > 0)) && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold ml-5 my-3 text-neutral-200">
              Public Taxonomies
            </h3>
            <SimpleTable<Taxonomy>
              headerClassName="sticky top-[54px] z-10"
              loading={publicTaxonomiesQuery.isLoading}
              loadingSkeletonCount={LOADING_SKELETON_COUNT}
              data={filteredPublicTaxonomies}
              sortedBy={undefined}
              columns={columns}
              onSortedByChange={() => {}}
              onRowClick={(row) => {
                navigate(`/taxonomy-management/${row._id}`);
              }}
              actions={[{}, {}]}
            />
          </div>
        )}

        {(taxonomiesQuery.isLoading || hasOrganizationResults) && (
          <div>
            {(publicTaxonomiesQuery.isLoading ||
              (filteredPublicTaxonomies &&
                filteredPublicTaxonomies.length > 0)) && (
              <h3 className="text-sm font-semibold ml-5 my-3 text-neutral-200">
                Organization Taxonomies
              </h3>
            )}
            {taxonomiesQuery.isError ? (
              <StatusMessage
                variant="error"
                icon={AlertCircle}
                title="Error Loading Taxonomies"
                description={
                  taxonomiesQuery.error?.message ||
                  "An error occurred while fetching taxonomies. Please refresh the page or contact support if the issue persists."
                }
              />
            ) : (
              <SimpleTable<Taxonomy>
                headerClassName="sticky top-[54px] z-10"
                loading={taxonomiesQuery.isLoading}
                loadingSkeletonCount={LOADING_SKELETON_COUNT}
                data={taxonomiesQuery.data?.items}
                sortedBy={sortBy}
                columns={columns}
                onSortedByChange={handleSortByChange}
                onRowClick={(row) => {
                  navigate(`/taxonomy-management/${row._id}`);
                }}
                actions={taxonomyActions}
                onActionTrigger={handleTaxonomyActions}
              />
            )}
          </div>
        )}

        {hasBothEmpty && !isLoading && (
          <div className="flex items-center justify-center h-[calc(100vh-200px)]">
            {search ? (
              <StatusMessage
                variant="info"
                icon={Search}
                title="No Taxonomies Found"
                description={`No taxonomies match your search "${search}". Try adjusting your search terms.`}
              />
            ) : (
              <StatusMessage
                variant="info"
                icon={Search}
                title="No Taxonomy Yet"
                description="There's currently no taxonomy available - Please create a new taxonomy entry to begin"
              />
            )}
          </div>
        )}
      </TaxonomyLayout>

      <TaxonomyModal
        editTaxonomy={editTaxonomy}
        open={isNewTaxonomyModalOpen}
        onOpenChange={handleTaxonomyModalClose}
        onTaxonomyCreate={handleTaxonomyCreated}
      />
    </>
  );
}
