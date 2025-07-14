import dayjs from "dayjs";
import { Search, FolderTree, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import Button from "@/components/ui/ShadcnButton";
import { ROLE_ADMIN } from "@/models/Organization";
import { Taxonomy } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyModal from "./NewTaxonomyModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

const columns: Column<Taxonomy>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    key: "nodes",
    label: "Nodes",
    sortable: false,
    format: (value) => Object.keys(value as Record<string, unknown>).length,
    render: (_, nodeCount: number) => {
      return (
        <div className="flex flex-row items-center gap-2">
          <FolderTree size={16} />
          <div>{nodeCount}</div>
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
  } = useTaxonomiesQuery();

  const navigate = useNavigate();
  const { currentOrganization } = useUserStore();
  const [isNewTaxonomyModalOpen, setIsNewTaxonomyModalOpen] = useState(false);

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;
  const totalPages = taxonomiesQuery.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
  }

  function handlePageChange(page: number) {
    setPage(page);
  }

  console.log({ items: taxonomiesQuery.data?.items });

  return (
    <>
      <TaxonomyLayout
        header={
          isAdmin && (
            <Button
              variant="default"
              onClick={() => setIsNewTaxonomyModalOpen(true)}
            >
              Create Taxonomy
            </Button>
          )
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
        {taxonomiesQuery.isLoading || taxonomiesQuery.data?.items?.length ? (
          <SimpleTable<Taxonomy>
            headerClassName="sticky top-[54px] z-10"
            loading={taxonomiesQuery.isLoading}
            loadingSkeletonCount={ROWS_PER_PAGE}
            error={
              taxonomiesQuery.isError
                ? "An error occurred while fetching taxonomies"
                : undefined
            }
            data={taxonomiesQuery.data?.items}
            sortedBy={sortBy}
            columns={columns}
            onSortedByChange={handleSortByChange}
            onRowClick={(row) => {
              navigate(`/taxonomy-management/${row._id}`);
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col gap-2 items-center justify-center">
            <div className="border-2 border-royal-100 border-dashed rounded-full p-2 text-royal-50">
              <div className="border-2 border-royal-100 border-double rounded-full p-6 bg-neutral-600">
                <Search size={32} />
              </div>
            </div>
            <h3 className="text-h3">No Taxonomy Yet</h3>
            <p className="text-p">
              There's currently no taxonomy available - Please create a new
              taxonomy entry to begin
            </p>
          </div>
        )}
      </TaxonomyLayout>

      <NewTaxonomyModal
        open={isNewTaxonomyModalOpen}
        onOpenChange={setIsNewTaxonomyModalOpen}
      />
    </>
  );
}
