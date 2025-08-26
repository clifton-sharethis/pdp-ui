import { SlidersHorizontal } from "lucide-react";
import React from "react";

import { buildHierarchyPath, flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

interface AudienceListPanelProps {
  audiences: TaxonomyNode[];
  nodesTree: TreeNode[];
  editable?: boolean;
  audienceNames?: Record<string, string>;
  onAudienceNameChange?: (audienceId: string, name: string) => void;
}

const AudienceListPanel: React.FC<AudienceListPanelProps> = ({
  audiences,
  nodesTree,
  editable = false,
  audienceNames,
  onAudienceNameChange,
}) => {
  if (audiences.length === 0) {
    return (
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-900">
          Audiences (0)
        </label>
        <div className="border border-gray-200 rounded-md bg-gray-50 p-3">
          <div className="text-sm text-gray-500 italic">
            No audiences found in this node
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-900">
        Audiences ({audiences.length})
      </label>
      <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3 bg-gray-50">
        {audiences.map((audience) => {
          const { nodes: flatNodes } = flattenTreeToNodes(nodesTree);
          const fullPath = buildHierarchyPath(audience, flatNodes);

          if (editable) {
            const folderPath = fullPath
              .split(" > ")
              .slice(0, -1) // Remove the audience name itself
              .join(" > ");

            const displayName =
              audienceNames?.[audience.id.toString()] || audience.name;

            return (
              <div
                key={audience.id}
                className="flex items-center gap-2 bg-white p-2 rounded border"
              >
                <SlidersHorizontal
                  size={16}
                  className="text-neutral-200 flex-shrink-0"
                />
                {folderPath && (
                  <span className="text-sm text-gray-500 flex-shrink-0">
                    {folderPath} &gt;
                  </span>
                )}
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) =>
                    onAudienceNameChange?.(
                      audience.id.toString(),
                      e.target.value
                    )
                  }
                  className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Audience name"
                />
              </div>
            );
          } else {
            return (
              <div
                key={audience.id}
                className="flex items-center gap-2 bg-white p-2 rounded border"
              >
                <SlidersHorizontal
                  size={16}
                  className="text-neutral-200 flex-shrink-0"
                />
                <span className="flex-1 px-2 py-1 text-sm">{fullPath}</span>
              </div>
            );
          }
        })}
      </div>
    </div>
  );
};

export default AudienceListPanel;
