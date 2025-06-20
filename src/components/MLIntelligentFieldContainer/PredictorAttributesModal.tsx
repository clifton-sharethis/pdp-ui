import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import React, { useEffect, useState } from "react";

import Checkbox from "@/components/Checkbox";
import Modal, { ModalProps } from "@/components/Modal";
import { API } from "@/lib/services/api";

import Button from "../ui/ShadcnButton";

type MLIntelligentFieldContainerProps = {
  onOpenChange: (open: boolean) => void;
  onConfirm: (key: string, value: string | string[] | boolean) => void;
  predictors?: string[];
} & ModalProps;

const PredictorAttributesModal: React.FC<MLIntelligentFieldContainerProps> = ({
  onConfirm,
  onOpenChange,
  predictors = [],
  ...props
}) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAllSelected, setIsAllSelected] = useState(false);

  const { data: predictorAttributes, isFetching: isPredictorsLoading } =
    useQuery({
      queryKey: ["predictors", searchQuery],
      queryFn: () => API.getPredictorAttributes(searchQuery),
      refetchOnWindowFocus: false,
      refetchOnMount: true,
    });

  useEffect(() => {
    if (!predictorAttributes) return;

    const initialSelected = predictorAttributes
      .filter((attribute) => predictors.includes(attribute.original))
      .map((attribute) => attribute.original);

    // Only update if the selection actually changed
    setSelected((prev) => {
      const hasChanged =
        prev.length !== initialSelected.length ||
        !prev.every((item) => initialSelected.includes(item));
      return hasChanged ? initialSelected : prev;
    });

    setIsAllSelected(initialSelected.length === predictorAttributes.length);
  }, [predictors, predictorAttributes]);

  const handleIsAllSelected = () => {
    const selectAllState = !isAllSelected;
    setIsAllSelected(selectAllState);
    if (selectAllState === true) {
      setSelected(
        predictorAttributes?.map((attribute) => attribute.original) || []
      );
    } else {
      setSelected([]);
    }
  };

  const handleSearch = () => {
    setSearchQuery(search);
  };

  const handleModalOpenChange = (change: boolean) => {
    onOpenChange(change);
  };

  function toggleAttribute(
    e: React.ChangeEvent<HTMLInputElement>,
    original: string
  ): void {
    let selectedPredictors = [...selected];
    if (e.target.checked) {
      selectedPredictors.push(original);
    }
    if (!e.target.checked) {
      selectedPredictors = selectedPredictors.filter(
        (predictor) => predictor !== original
      );
    }
    setSelected(selectedPredictors);
  }

  function handleConfirmSelection(): void {
    onConfirm("predictors", selected);
    onOpenChange(false);
  }

  return (
    <Modal
      {...props}
      title="Add Predictors"
      wrapperClassName="max-w-2xl"
      contentClassName="!p-0"
      onOpenChange={handleModalOpenChange}
    >
      <div
        className={
          isPredictorsLoading ? "pointer-events-none opacity-50 p-4" : "p-4"
        }
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search Predictors"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mb-4"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // prevent form submission or other default behavior
                handleSearch();
              }
            }}
          />
          {isPredictorsLoading && (
            <Loader2 size={36} className="animate-spin text-royal mb-3" />
          )}
          {!isPredictorsLoading && (
            <Button className="mb-3" onClick={handleSearch}>
              Search
            </Button>
          )}
        </div>
        {predictorAttributes?.length && (
          <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
            <label
              key="all predictors"
              className="flex items-center space-x-2 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
            >
              <Checkbox
                checked={isAllSelected}
                onChange={handleIsAllSelected}
              />
              <span className="text-sm text-gray-800">All Attributes</span>
            </label>
            {predictorAttributes.map((attribute) => (
              <label
                key={attribute?.original}
                className="flex items-center space-x-2 cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
              >
                <Checkbox
                  checked={selected.includes(attribute.original)}
                  onChange={(e) => toggleAttribute(e, attribute.original)}
                />
                <span className="text-sm text-gray-800">
                  {attribute?.transformed}
                </span>
              </label>
            ))}
          </div>
        )}
        <hr className="border-t border-gray-200 mt-4" />

        <div className="flex justify-end mt-3">
          <Button onClick={handleConfirmSelection}>Apply Selection</Button>
        </div>
      </div>
    </Modal>
  );
};

export default PredictorAttributesModal;
