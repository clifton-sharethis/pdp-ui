import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import {
  contextualSimilarityDetailFormToPayload,
  type ContextualSimilarityDetailForm,
} from "@/models/ContextualSimilarityModel";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/** Demo-only: marks insights pipeline as processed (dataSource.status). */
export function DemoInsightsProcessedButton({
  form,
  modelId,
}: {
  form: ContextualSimilarityDetailForm;
  modelId: string;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const base = contextualSimilarityDetailFormToPayload(form);
      // `dataSource` is API-managed; intentionally set for demo/testing.
      const body = {
        ...base,
        // dataSource: { ...(form.dataSource ?? {}), status: "processed" },
        status: "processed",
      } as unknown as Parameters<typeof API.updateContextualSimilarityModel>[1];
      return API.updateContextualSimilarityModel(modelId, body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModel", modelId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModels"],
      });
      toast.success("Demo applied (insights status: processed).");
    },
    onError: () => {
      toast.error("Could not mark insights as processed.");
    },
  });

  return (
    <Button
      variant="outline"
      type="button"
      loading={mutation.isPending}
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
    >
      Demo Insights Processed
    </Button>
  );
}
