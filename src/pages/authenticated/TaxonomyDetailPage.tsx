import dayjs from "dayjs";
import { User } from "lucide-react";
import prettyBytes from "pretty-bytes";
import { useState } from "react";
import { useParams } from "react-router";

import SimplePagination from "@/components/SimplePagination";
import SimpleTable, {
  type Column,
  type SortBy,
} from "@/components/SimpleTable";
import Button from "@/components/ui/ShadcnButton";
import { ROLE_ADMIN } from "@/models/Organization";
import { TaxonomyDefinition } from "@/models/Taxonomy";
import {
  useTaxonomyDefinitionsQuery,
  useTaxonomyById,
} from "@/queries/taxonomy";
import { useUserStore } from "@/stores/use-user-store";

import NewTaxonomyAudienceModal from "./NewTaxonomyAudienceModal";
import TaxonomyLayout from "./TaxonomyLayout";

export const ROWS_PER_PAGE = 10;

const columns: Column<TaxonomyDefinition>[] = [
  {
    key: "name",
    label: "Name",
    sortable: true,
    headClassName: "w-full",
    cellClassName: "w-full",
  },
  {
    key: "estimatedSize",
    label: "Estimated Size",
    sortable: true,
    format: (value: unknown) => {
      const size = value as number;
      return prettyBytes(size);
    },
  },
  {
    key: "created_by.email",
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
    label: "Updated At",
    key: "updated_at",
    headClassName: "whitespace-nowrap w-[150px]",
    cellClassName: "w-[150px]",
    sortable: true,
    format: (value) => {
      return dayjs(`${value}`).format("YYYY-MM-DD");
    },
  },
];

export function TaxonomyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const taxonomy = useTaxonomyById(id!);
  const [isNewAudienceModalOpen, setIsNewAudienceModalOpen] = useState(false);

  const {
    query: definitionsQuery,
    sortBy,
    setSortBy,
    page,
    setPage,
  } = useTaxonomyDefinitionsQuery(id!);

  const { currentOrganization } = useUserStore();

  const isAdmin = currentOrganization?.role === ROLE_ADMIN;
  const totalPages = definitionsQuery.data?.numPages || 1;

  function handleSortByChange(sortBy: SortBy) {
    setSortBy(sortBy);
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
      <SimpleTable<TaxonomyDefinition>
        headerClassName="sticky top-[54px] z-10"
        loading={definitionsQuery.isLoading}
        loadingSkeletonCount={ROWS_PER_PAGE}
        error={
          definitionsQuery.isError
            ? "An error occurred while fetching taxonomy definitions"
            : undefined
        }
        data={definitionsQuery.data?.items}
        sortedBy={sortBy}
        columns={columns}
        onSortedByChange={handleSortByChange}
      />
      </TaxonomyLayout>
      
      <NewTaxonomyAudienceModal
        open={isNewAudienceModalOpen}
        onOpenChange={setIsNewAudienceModalOpen}
        currentTaxonomy={taxonomy}
      />
    </>
  );
}
