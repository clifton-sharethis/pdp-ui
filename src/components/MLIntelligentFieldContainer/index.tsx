import { Info } from "lucide-react";

import PredictorTag from "./PredictorTag";

const MLIntelligentFieldContainer = () => {
  return (
    <div className="border rounded-xl p-4 shadow-md w-full max-w-md mx-auto bg-neutral-600">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <h2 className="text-purple-500 text-xs font-bold">
            Intelligent ML Signals
          </h2>
          <Info size={16} className="text-purple-500" />
        </div>
        <button className="text-purple-700 text-xs font-medium hover:underline border border-purple-700 px-3 py-1 rounded-full">
          Add Predictors
        </button>
      </div>

      <div className="border border-purple-200 rounded-md p-3 bg-white">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <h3 className="text-xs text-purple-500 font-bold">Predictors</h3>
            <Info size={16} className="text-purple-500" />
          </div>

          <button className="text-xs text-purple-600 hover:underline">
            Clear
          </button>
        </div>

        <div className="mb-4">
          <p className="text-xs font-medium text-gray-600 mb-3">
            Applied Predictors
          </p>
          <div className="flex flex-wrap gap-2">
            <PredictorTag
              text="Jobs & Education > Colleges Universities 3.96M"
              onChange={() => {
                console.log("remove");
              }}
              className="bg-gray-100 gap-2 text-[#6B6A8D] font-semibold	 text-[10px] flex items-center px-3 py-1 rounded-[5px]"
            />
            <PredictorTag
              text="Jobs & Education > Colleges Universities 3.96M"
              onChange={() => {
                console.log("remove");
              }}
              className="bg-gray-100 gap-2 text-[#6B6A8D] font-semibold	 text-[10px] flex items-center px-3 py-1 rounded-[5px]"
            />
            <PredictorTag
              text="Jobs & Education > Colleges Universities 3.96M"
              onChange={() => {
                console.log("remove");
              }}
              className="bg-gray-100 gap-2 text-[#6B6A8D] font-semibold	 text-[10px] flex items-center px-3 py-1 rounded-[5px]"
            />
          </div>
        </div>
        <hr className="mt-2 mb-1 border-t border-neutral-400 mb-2" />
        <div>
          <p className="text-xs font-medium text-gray-600 mb-3">
            Suggested Predictors
          </p>
          <div className="flex flex-col gap-2">
            <PredictorTag
              isSuggested={true}
              text="Jobs & Education > Training Certification"
              onChange={() => {
                console.log("add");
              }}
              className="bg-yellow-200 gap-2 text-gray-800 text-[10px] px-3 py-1 rounded-[5px] flex items-center w-fit hover:bg-yellow-100/50"
            />
            <PredictorTag
              isSuggested={true}
              text="Jobs & Education > Standardized Admissions Tests"
              onChange={() => {
                console.log("add");
              }}
              className="bg-yellow-200 gap-2 text-gray-800 text-[10px] px-3 py-1 rounded-[5px] flex items-center w-fit hover:bg-yellow-100/50"
            />
            <PredictorTag
              isSuggested={true}
              text="Jobs & Education > Standardized Admissions Tests"
              onChange={() => {
                console.log("add");
              }}
              className="bg-yellow-200 gap-2 text-gray-800 text-[10px] px-3 py-1 rounded-[5px] flex items-center w-fit hover:bg-yellow-100/50"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MLIntelligentFieldContainer;
