import { Transition } from "@headlessui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Network, Trash } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import AddToTaxonomyModal from "@/components/AddToTaxonomyModal";
import AutoSaveIndicator from "@/components/AutoSaveIndicator";
import Button, { ButtonPreset } from "@/components/Button";
import IconButton from "@/components/IconButton";
import Navbar from "@/components/Navbar";
import OnClickOutside from "@/components/OnClickOutside";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import { useIsCurrentAudiencePublicTaxonomy } from "@/hooks/useIsCurrentAudiencePublicTaxonomy";
import useRecentConversations from "@/hooks/useRecentConversations";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import {
  getConversationQueryKey,
  getTaxonomyConversationQueryKey,
} from "@/queries/conversation";

import ConversationNameEditor from "./ConversationNameEditor";

interface ConversationNavbarProps {
  conversation: Conversation;
  onUpdateAudience: () => void;
}

const ConversationNavbar = ({ conversation }: ConversationNavbarProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const { data: recentConversations, removeConversation } =
    useRecentConversations();
  const { data: organizationDa } = useCurrentOrganization();

  const { isPublicTaxonomy } = useIsCurrentAudiencePublicTaxonomy();

  const { mutateAsync } = useMutation({
    mutationFn: async (conversation: Conversation) => {
      if (conversation.taxonomy?._id && conversation?.taxonomy?.nodeId) {
        await API.deleteTaxonomyNode(
          conversation.taxonomy?._id,
          conversation.taxonomy.nodeId
        );
      } else {
        return API.removeConversation(conversation._id);
      }
    },
    mutationKey: ["conversation", conversation._id],
    onSuccess: () => {
      removeConversation(conversation._id);

      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversation._id),
      });

      if (conversation.taxonomy?._id) {
        queryClient.invalidateQueries({ queryKey: ["taxonomy"] });
        queryClient.invalidateQueries({ queryKey: ["taxonomy-tree"] });
        queryClient.invalidateQueries({ queryKey: ["public-taxonomies"] });

        if (conversation.taxonomy.nodeId) {
          queryClient.invalidateQueries({
            queryKey: getTaxonomyConversationQueryKey(
              conversation.taxonomy._id,
              conversation.taxonomy.nodeId.toString()
            ),
          });
        }
      }
    },
  });

  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [isAddToTaxonomyOpen, setIsAddToTaxonomyOpen] = useState(false);

  const handleDelete = async () => {
    const isFromTaxonomy = !!conversation.taxonomy?._id;
    const title = isFromTaxonomy
      ? "Delete Taxonomy Audience"
      : "Delete Audience";
    const description = isFromTaxonomy
      ? "Are you sure you want to delete this taxonomy audience?"
      : "Are you sure you want to delete this audience?";

    confirm({
      title,
      description,
      onConfirm: async () => {
        try {
          await mutateAsync(conversation);

          if (conversation.taxonomy?._id) {
            navigate(`/taxonomy-management/${conversation.taxonomy._id}`);
          } else {
            const otherConversations = (recentConversations || []).filter(
              ({ _id }) => _id !== conversation._id
            );

            if (otherConversations.length !== 0) {
              navigate(`/conversations/${otherConversations[0]._id}/assistant`);
            } else {
              navigate(`/conversations`);
            }
          }

          toast.success(
            isFromTaxonomy
              ? "Taxonomy audience deleted successfully"
              : "Audience deleted successfully"
          );
        } catch {
          toast.error(
            isFromTaxonomy
              ? "Failed to delete taxonomy audience, please try again."
              : "Failed to delete audience, please try again."
          );
        }
      },
    });
  };

  const handleAddToTaxonomy = () => {
    setIsAddToTaxonomyOpen(true);
  };

  const handleAddToTaxonomySuccess = () => {
    toast.success("Audience added to taxonomy successfully");
  };

  const actionItems: {
    Icon: JSX.Element;
    label: string;
    preset: ButtonPreset;
    onClick: () => void;
    disabled?: boolean;
    disabledTooltip?: string;
    dataCy?: string;
  }[] = [];

  if (!isPublicTaxonomy) {
    // Only show "Add to Taxonomy" for custom audiences (not already in a taxonomy) and without deliveries
    if (
      organizationDa?.organization?.taxonomyFeatures?.enabled &&
      !conversation.taxonomy?._id &&
      (!conversation.audience?.status ||
        conversation.audience.status === "draft")
    ) {
      actionItems.push({
        Icon: <Network size={20} className="flex-0" />,
        label: "Add to Taxonomy",
        preset: "royal",
        onClick: handleAddToTaxonomy,
        dataCy: "add-to-taxonomy",
      });
    }

    actionItems.push({
      Icon: <Trash size={20} className="flex-0" />,
      label: "Delete",
      preset: "error",
      onClick: handleDelete,
      disabled:
        conversation.audience?.status &&
        conversation.audience.status !== "draft",
      disabledTooltip:
        "Cannot delete conversation while delivery is configured.",
      dataCy: "delete-conversation",
    });
  }

  return (
    <>
      <Navbar>
        <ConversationNameEditor disabled={isPublicTaxonomy} />

        <div className="md:hidden flex items-center gap-2 flex-0">
          <div className="relative xl:hidden">
            <IconButton
              onClick={() => setIsActionsOpen(true)}
              aria-label="Open options"
            >
              <MoreVertical />
            </IconButton>

            <Transition
              show={isActionsOpen}
              enter="transition duration-100 ease-out"
              enterFrom="transform scale-95 opacity-0"
              enterTo="transform scale-100 opacity-100"
              leave="transition duration-75 ease-out"
              leaveFrom="transform scale-100 opacity-100"
              leaveTo="transform scale-95 opacity-0"
            >
              <OnClickOutside
                onClickOutside={() => setIsActionsOpen(false)}
                className="bg-white p-2 absolute top-full right-0 border border-gray-100 rounded-md shadow-md flex flex-row gap-4"
              >
                {actionItems.map(
                  ({ disabled, disabledTooltip, Icon, label, onClick }) => (
                    <Button
                      key={label}
                      preset="gray"
                      className="w-full flex items-center justify-start gap-2 whitespace-nowrap rounded"
                      onClick={onClick}
                      disabled={disabled}
                      tooltip={disabled ? disabledTooltip : undefined}
                    >
                      {Icon}
                      {label}
                    </Button>
                  )
                )}
              </OnClickOutside>
            </Transition>
          </div>
        </div>
        <div className="max-md:hidden flex items-center gap-2 flex-0">
          <AutoSaveIndicator trigger={conversation.audience} />
          {actionItems.map(
            ({
              dataCy,
              disabled,
              disabledTooltip,
              Icon,
              label,
              preset,
              onClick,
            }) => (
              <Button
                key={label}
                preset={preset}
                className="flex items-center gap-2"
                onClick={onClick}
                disabled={disabled}
                tooltip={disabled ? disabledTooltip : undefined}
                data-cy={dataCy}
              >
                {Icon}
                {label}
              </Button>
            )
          )}
        </div>
      </Navbar>

      <AddToTaxonomyModal
        open={isAddToTaxonomyOpen}
        onOpenChange={setIsAddToTaxonomyOpen}
        conversation={conversation}
        onSuccess={handleAddToTaxonomySuccess}
      />
    </>
  );
};

export default ConversationNavbar;
