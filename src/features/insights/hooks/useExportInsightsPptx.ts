import { useCallback } from "react";
import { toast } from "sonner";

import exportCustomInsights from "@/lib/pptx-export/exportCustomInsights";
import { useUserStore } from "@/stores/use-user-store";

export function useExportInsightsPptx() {
  const name = useUserStore((s) => s.name);
  const email = useUserStore((s) => s.email);
  const org = useUserStore((s) => s.currentOrganization?.name ?? "");

  return useCallback(
    (container: HTMLElement | null, reportTitle: string) => {
      if (!container) {
        toast.error(
          "There was a problem exporting your insights, please contact support."
        );
        return;
      }
      void exportCustomInsights(container, {
        reportTitle,
        userName: name,
        email,
        orgName: org,
      });
    },
    [name, email, org]
  );
}
