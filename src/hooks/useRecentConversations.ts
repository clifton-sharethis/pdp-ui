import { useQuery, useQueryClient } from "@tanstack/react-query";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { QueryOptions } from "@/models/QueryOptions";
import { useUserStore } from "@/stores/use-user-store";

const useRecentConversations = () => {
  const queryClient = useQueryClient();
  const { currentOrganization, email } = useUserStore();
  const recentConversations = useQuery({
    queryKey: ["recentConversations", currentOrganization, email],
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
          "created_by.email",
        ],
        "created_by.email": email,
      } as QueryOptions & { "created_by.email": string }),
    select: ({ items }) => items,
    enabled: !!email,
  });

  const removeConversation = (id: string) => {
    queryClient.setQueryData(
      ["recentConversations", currentOrganization, email],
      (data: { items: Conversation[] }) => {
        return {
          items: data.items.filter((conversation) => conversation._id !== id),
        };
      }
    );
  };

  const updateConversationName = (id: string, newName: string) => {
    queryClient.setQueryData(
      ["recentConversations", currentOrganization, email],
      (data: { items: Conversation[] }) => {
        return {
          items: data.items.map((conversation) => {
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
