import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";

import { Badge } from "@/components/Badge";
import Button from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { uppercaseFirstLetter } from "@/lib/valueFormatters";
import { Delivery } from "@/models/Conversation";
import { getTaxonomyConversationQueryKey } from "@/queries/conversation";

export const TaxonomyAudienceDelivery = () => {
  const queryClient = useQueryClient();
  const params = useParams();
  const { data: conversation, isLoading } = useCurrentConversation();

  const { mutateAsync: archiveDelivery } = useMutation({
    mutationFn: (deliveryKey: string) =>
      API.archiveTaxonomyConversationDelivery({
        conversationId: conversation?._id || "",
        deliveryKey,
      }),
    onSuccess: () => {
      toast.success("Delivery archived successfully");

      // Invalidate the taxonomy conversation query to refetch deliveries
      const taxonomyId = params.id as string;
      const audienceId = params.audienceId as string;
      queryClient.invalidateQueries({
        queryKey: getTaxonomyConversationQueryKey(taxonomyId, audienceId),
      });
    },
    onError: (error) => {
      toast.error(`Failed to archive delivery: ${error.message}`);
    },
  });

  const deliveriesMap = conversation?.deliveries || {};
  const deliveriesEntries = Object.entries(deliveriesMap).sort(
    ([, a], [, b]) => {
      const dateA = new Date(a.updated_at || a.created_at);
      const dateB = new Date(b.updated_at || b.created_at);
      return dateB.getTime() - dateA.getTime();
    }
  );

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-4">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  const handleArchiveDelivery = async (deliveryKey: string) => {
    try {
      await archiveDelivery(deliveryKey);
    } catch (error) {
      console.error("Error archiving delivery:", error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDestinationNames = (delivery: Delivery) => {
    return (
      delivery.destinations?.map((d) => d.name).join(", ") ||
      "Unknown Destination"
    );
  };

  const getBadgeVariant = (status: string): "default" | "archived" => {
    return status === "active" ? "default" : "archived";
  };

  if (!conversation?.taxonomy) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto p-4">
      {deliveriesEntries.length === 0 ? (
        <div className="border border-gray-200 rounded-lg p-6 text-center text-gray-500">
          No deliveries found
        </div>
      ) : (
        <div className="space-y-4">
          {deliveriesEntries.map(([deliveryKey, delivery]) => (
            <div
              key={deliveryKey}
              className="border border-gray-200 rounded-lg p-4 bg-white"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-medium text-gray-900">
                      {getDestinationNames(delivery)}
                    </h4>
                    <Badge variant={getBadgeVariant(delivery.status)}>
                      {uppercaseFirstLetter(delivery.status)}
                    </Badge>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>
                      <span className="font-medium">Updated:</span>{" "}
                      {formatDate(delivery.updated_at || delivery.created_at)}
                    </p>
                    {delivery.countries && delivery.countries.length > 0 && (
                      <p>
                        <span className="font-medium">Countries:</span>{" "}
                        {delivery.countries.join(", ")}
                      </p>
                    )}
                    {delivery.datasphere_id && (
                      <p>
                        <span className="font-medium">Datasphere ID:</span>{" "}
                        {delivery.datasphere_id}
                      </p>
                    )}
                  </div>
                </div>
                {delivery.status === "active" && (
                  <div className="flex-shrink-0 ml-4">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleArchiveDelivery(deliveryKey)}
                    >
                      Archive
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
