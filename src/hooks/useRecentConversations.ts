import { useQuery, useQueryClient } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

const useRecentConversations = () => {
  const queryClient = useQueryClient();
  const { currentOrganization } = useUserStore();
  const recentConversations = useQuery({
    queryKey: ["recentConversations", currentOrganization],
    queryFn: () =>
      API.getConversations({
        limit: 5,
        sort: "updated_at,-1",
        fields: [
          "_id",
          "name",
          "updated_at",
          "data_source",
          "audience.countries",
          "taxonomy",
        ],
      }),
    select: (data) => data.items.filter((item: any) => 
      !item.taxonomy || (!item.taxonomy._id && !item.taxonomy.nodeId)
    ),
  });

  const removeConversation = (id: string) => {
    queryClient.setQueryData(
      ["recentConversations", currentOrganization],
      (data: any) => {
        return {
          items: data.items.filter(
            (conversation: any) => conversation._id !== id
          ),
        };
      }
    );
  };

  const updateConversationName = (id: string, newName: string) => {
    queryClient.setQueryData(
      ["recentConversations", currentOrganization],
      (data: any) => {
        return {
          items: data.items.map((conversation: any) => {
            if (conversation._id === id) {
              return {
                ...conversation,
                name: newName,
              };
            }

            return conversation;
          }),
        };
      }
    );
  };

  return {
    ...recentConversations,
    updateConversationName,
    removeConversation,
  };
};

export default useRecentConversations;
