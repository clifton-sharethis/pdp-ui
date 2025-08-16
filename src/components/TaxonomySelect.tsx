import React, { useMemo } from "react";

import Select from "@/components/Select";
import { cn } from "@/lib/utils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

interface TaxonomySelectProps {
  className?: string;
  value?: string;
  onChange?: (taxonomyId: string) => void;
  placeholder?: string;
}

const TaxonomySelect: React.FC<TaxonomySelectProps> = ({
  className,
  value,
  onChange,
  placeholder = "Select a taxonomy...",
}) => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();
  const taxonomies = useMemo(() => {
    return taxonomiesQuery?.data?.items || [];
  }, [taxonomiesQuery?.data?.items]);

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
