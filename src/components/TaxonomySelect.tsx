import { useQuery } from "@tanstack/react-query";
import React, { useMemo } from "react";

import Select from "@/components/Select";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

interface TaxonomySelectProps {
  className?: string;
  value?: string;
  onChange?: (taxonomyId: string) => void;
  placeholder?: string;
  hidePublicTaxonomies?: boolean;
}

const TaxonomySelect: React.FC<TaxonomySelectProps> = ({
  className,
  value,
  onChange,
  placeholder = "Select a taxonomy...",
  hidePublicTaxonomies = false,
}) => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
    enabled: !hidePublicTaxonomies,
  });

  const taxonomies = useMemo(() => {
    const regularTaxonomies = taxonomiesQuery?.data?.items || [];
    const publicTaxonomies = hidePublicTaxonomies ? [] : (publicTaxonomiesQuery?.data || []);

    const combined = [...regularTaxonomies, ...publicTaxonomies];
    const uniqueTaxonomies = combined.filter(
      (taxonomy, index, self) =>
        self.findIndex((t) => t._id === taxonomy._id) === index
    );

    return uniqueTaxonomies;
  }, [taxonomiesQuery?.data?.items, publicTaxonomiesQuery?.data, hidePublicTaxonomies]);

  const options = useMemo(() => {
    return taxonomies.map((taxonomy) => ({
      value: taxonomy._id,
      label: taxonomy.name,
    }));
  }, [taxonomies]);

  const selectedOption = options.find((option) => option.value === value);

  const handleChange = (option: { value: string; label: string } | null) => {
    onChange?.(option?.value || "");
  };

  return (
    <Select
      className={cn("border border-neutral-300 !rounded-md text-sm", className)}
      value={selectedOption}
      onChange={handleChange}
      options={options}
      placeholder={placeholder}
      isClearable
    />
  );
};

export default TaxonomySelect;
