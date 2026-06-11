import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { StatusBadge } from "@/components/StatusBadge";
import { contextualSimilarityModelStatusToIntent } from "@/lib/statusIntentMaps";
import type { ContextualSimilarityModel } from "@/models/ContextualSimilarityModel";

type Status = ContextualSimilarityModel["status"];

interface CsmModelHeaderProps {
  displayName: string;
  status?: Status;
  rightContent?: ReactNode;
}

export function CsmModelHeader({
  displayName,
  status,
  rightContent,
}: CsmModelHeaderProps) {
  return (
    <div className="flex flex-row items-center gap-3 w-full flex-wrap">
      <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
        <Link
          to="/contextual-similarity"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-50 text-neutral-300 hover:text-neutral-100 transition-colors shrink-0"
          aria-label="Back to Contextual Similarity list"
          title="Back"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <span className="text-h5 sb shrink-0">Contextual Similarity</span>
        <span className="shrink-0 text-neutral-300" aria-hidden>
          &gt;
        </span>
        <span
          className="min-w-0 truncate text-h5 sb text-neutral-100"
          title={displayName}
        >
          {displayName}
        </span>
        {status && (
          <StatusBadge
            intent={contextualSimilarityModelStatusToIntent(status)}
            className="shrink-0"
          >
            {status}
          </StatusBadge>
        )}
      </div>
      {rightContent !== undefined && (
        <div className="flex-1 flex flex-row justify-end gap-2 min-w-[8rem]">
          {rightContent}
        </div>
      )}
    </div>
  );
}
