import { Plus } from "lucide-react";
import React from "react";

import SelectMultiFreeform from "./SelectMultiFreeform";

export interface AppliedSuggestedPanelProps {
  sufix?: string;
  applied?: Item[];
  suggested?: Item[];
  onAppliedChange: (applied: Item[]) => void;
  onSuggestedAdd: (value: string) => void;
}

interface Item {
  label?: string;
  value: string;
}

const AppliedSuggestedPanel: React.FC<AppliedSuggestedPanelProps> = ({
  sufix,
  applied,
  suggested,
  onAppliedChange,
  onSuggestedAdd,
}) => {
  const selectFieldContainerAdjust = "-ml-2 !w-[calc(100%_+_1rem)] -mb-2";

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-p  mb-1">
        Applied{sufix && <> {sufix}</>}
        <br />
      </h3>
      <SelectMultiFreeform
        className={selectFieldContainerAdjust}
        name="keywords"
        freeform
        options={undefined}
        value={applied?.map((item) => item.value)}
        onValueChange={(newValue) => {
          onAppliedChange(newValue.map((value) => ({ value }) as Item));
        }}
      />
      {suggested?.length && (
        <>
          <hr className="mt-2 mb-1 border-t border-neutral-400" />
          <h3 className="text-p  mb-1">
            Similar suggested {sufix && <> {sufix}</>}
          </h3>
          <div
            className="flex gap-2 flex-wrap pb-1"
            data-cy="suggested-keywords"
          >
            {suggested.map(({ value }) => (
              <button
                className="px-2 py-1 rounded-md flex items-center gap-1 bg-yellow-200 hover:bg-yellow-100/50"
                key={value}
                onClick={() => onSuggestedAdd(value)}
              >
                <span className="text-small">{value}</span>
                <Plus size={14} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default AppliedSuggestedPanel;
