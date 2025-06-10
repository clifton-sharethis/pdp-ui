import { useQuery } from "@tanstack/react-query";
import { Info, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { transformPredictorAttribute } from "@/lib/predictors";
import { API } from "@/lib/services/api";

import PredictorAttributesModal from "./PredictorAttributesModal";
import PredictorTag from "./PredictorTag";
import Checkbox from "../Checkbox";
import SimpleTooltip from "../SimpleTooltip";

interface MLIntelligentFieldContainerProps {
  conversationId: string;
  predictors?: string[];
  onConfirm: (key: string, value: string | string[] | boolean) => void;
}

const MLIntelligentFieldContainer = ({
  conversationId,
  onConfirm,
  predictors,
}: MLIntelligentFieldContainerProps) => {
  const [isPredictorsModalOpen, setIsPredictorsModalOpen] = useState(false);
  const [selectedSuggestedPredictors, setSelectedSuggestedPredictors] =
    useState<string[]>([]);

  const { data: topCategories, isFetching: isFetchingTopCategories } = useQuery(
    {
      queryKey: ["suggested-predictors", conversationId],
      queryFn: () => {
        if (predictors?.length) {
          return API.getEnhancedQuery(conversationId, {
            field: "categories",
            metric: "overindex",
            type: "bar",
          });
        } else {
          return API.getDataSourceInsightsQuery(conversationId, {
            field: "categories",
            metric: "overindex",
            type: "bar",
          });
        }
      },

      refetchOnWindowFocus: false,
      select: (data) => {
        const filteredSuggested = data?.selectedData?.filter(
          (item) => !predictors?.includes(item)
        );
        return filteredSuggested?.slice(0, 5) || [];
      },
      enabled: !!conversationId,
    }
  );

  useEffect(() => {
    if (predictors?.length) {
      setSelectedSuggestedPredictors([]);
    }
  }, [predictors]);

  const handleAddPredictor = () => {
    setIsPredictorsModalOpen(!isPredictorsModalOpen);
  };

  const handleClearPredictors = () => {
    if (!predictors?.length) return;
    onConfirm("predictors", []);
  };

  function handleRemovePredictor(predictor: string): void {
    let selectedPredictors = predictors?.length ? [...predictors] : [];
    selectedPredictors = selectedPredictors.filter(
      (item) => item !== predictor
    );
    onConfirm("predictors", selectedPredictors);
  }

  function handleAddSuggestedPredictor(): void {
    if (selectedSuggestedPredictors.length <= 0) return;

    const currentPredictors = predictors?.length ? [...predictors] : [];
    const suggestedPredictors = [...selectedSuggestedPredictors];
    const newPredictors = currentPredictors.concat(suggestedPredictors);
    onConfirm("predictors", newPredictors);
  }

  function handleSelectSuggestedPredictor(
    e: React.ChangeEvent<HTMLInputElement>,
    predictor: string
  ): void {
    let updatedSelected = [...selectedSuggestedPredictors];
    if (e.target.checked) {
      updatedSelected.push(predictor);
    } else {
      updatedSelected = updatedSelected.filter((item) => item !== predictor);
    }
    setSelectedSuggestedPredictors(updatedSelected);
  }

  return (
    <div className="flex flex-wrap  border rounded-xl p-4 shadow-md w-full max-w-md mx-auto bg-neutral-600">
      <div className="flex flex-wrap items-center mb-4 w-full justify-between">
        <div className="flex items-center space-x-2">
          <h2 className="text-purple-600 text-[14px] font-bold">
            Intelligent ML Signals
          </h2>
          <SimpleTooltip
            value="Intelligent Behavioral Signals Powered by Machine Learning"
            side="top"
            className="text-[10px]"
          >
            <Info size={16} className="text-purple-500" />
          </SimpleTooltip>
        </div>
        <div></div>
      </div>

      <div className="flex flex-col border border-purple-200 rounded-md p-3 bg-white w-full">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-1">
            <h3 className="text-[14px] text-purple-600 font-bold">
              Predictors
            </h3>
            <SimpleTooltip
              value="Predictors are ML-generated signals that reflect a user’s inferred interests over time."
              side="top"
              className="text-[10px] w-[300px] whitespace-normal break-words ml-[54px] flex flex-wrap items-center"
            >
              <Info size={16} className="text-purple-500" />
            </SimpleTooltip>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleClearPredictors}
              className="text-purple-700 text-[10px] font-bold hover:underline border-2 border-purple-700 px-3 py-1 rounded-full"
            >
              Clear
            </button>
            <button
              onClick={handleAddPredictor}
              className="text-purple-700 text-[10px] font-bold hover:underline border-2 border-purple-700 px-3 py-1 rounded-full"
            >
              Add Predictors
            </button>
          </div>
        </div>

        <div className="flex flex-col mb-4">
          <p className="text-xs font-medium text-gray-600 mb-3">
            Applied Predictors
          </p>
          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
            {predictors && predictors?.length > 0 ? (
              predictors?.map((predictor, index) => (
                <PredictorTag
                  format={transformPredictorAttribute}
                  key={index}
                  text={predictor}
                  onChange={handleRemovePredictor}
                  className="bg-gray-100 gap-2 text-[#6B6A8D] font-semibold text-[10px] flex items-center w-full px-3 py-1 rounded-[5px]"
                />
              ))
            ) : (
              <p className="text-xs text-gray-500">No predictors applied</p>
            )}
          </div>
        </div>
        <hr className="mt-2 mb-1 border-t border-neutral-400 mb-2" />
        <div
          className={`flex flex-col ${isFetchingTopCategories ? "pointer-events-none opacity-50" : ""}`}
        >
          <div className="flex items-center justify-between w-full mb-3">
            <p className="text-xs font-medium text-gray-600 mb-0">
              Suggested Predictors
            </p>

            {isFetchingTopCategories ? (
              <div className="flex items-center justify-center">
                <Loader2 size={24} className="animate-spin text-royal mb-3" />
              </div>
            ) : (
              <div>
                <button
                  onClick={handleAddSuggestedPredictor}
                  className="text-purple-700 text-[10px] font-bold border-2 border-purple-700 px-3 py-1 rounded-full"
                >
                  Confirm Selection
                </button>
              </div>
            )}
          </div>

          {topCategories && topCategories?.length > 0 ? (
            <div className="flex flex-col gap-2">
              {topCategories?.map((category) => (
                <Checkbox
                  key={category}
                  value={category}
                  label={transformPredictorAttribute(category)}
                  checked={!!selectedSuggestedPredictors?.includes(category)}
                  onChange={(e) => handleSelectSuggestedPredictor(e, category)}
                  className="w-full [&_span]:w-[250px] [&_span]:whitespace-normal [&_span]:text-gray-800 [&_span]:font-normal [&_span]:text-[10px]"
                />
              ))}
            </div>
          ) : topCategories && topCategories?.length <= 0 ? (
            <p className="text-xs text-gray-500">
              No suggested predictors available
            </p>
          ) : null}
        </div>
        {isPredictorsModalOpen && (
          <PredictorAttributesModal
            predictors={predictors}
            onConfirm={onConfirm}
            open={isPredictorsModalOpen}
            onOpenChange={setIsPredictorsModalOpen}
          />
        )}
      </div>
    </div>
  );
};

export default MLIntelligentFieldContainer;
