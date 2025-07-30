import { Transition } from "@headlessui/react";
import { useMutation } from "@tanstack/react-query";
import { MoreVertical, Trash } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button, { ButtonPreset } from "@/components/Button";
import IconButton from "@/components/IconButton";
import Navbar from "@/components/Navbar";
import OnClickOutside from "@/components/OnClickOutside";
import SmartDefinitionToggle from "@/components/SmartDefinitionToggle";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { useConversationMutation } from "@/hooks/useConversationMutation";
import useRecentConversations from "@/hooks/useRecentConversations";
import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";

import ConversationNameEditor from "./ConversationNameEditor";

interface ConversationNavbarProps {
  conversation: Conversation;
  onUpdateAudience: () => void;
}

const ConversationNavbar = ({
  conversation,
  onUpdateAudience,
}: ConversationNavbarProps) => {
  const navigate = useNavigate();
  const confirm = useConfirmDialog();
  const { data: recentConversations, removeConversation } =
    useRecentConversations();

  const { mutate: updateConversation } = useConversationMutation(
    conversation?._id,
    onUpdateAudience
  );

  const { mutateAsync } = useMutation({
    mutationFn: async (conversation: Conversation) => {
      if (conversation.taxonomy?._id && conversation?.taxonomy?.nodeId) {
        await API.deleteTaxonomyNode(
          conversation.taxonomy?._id,
          conversation.taxonomy.nodeId
        );
      }
      return API.removeConversation(conversation._id);
    },
    mutationKey: ["conversation", conversation._id],
    onSuccess: () => {
      removeConversation(conversation._id);
    },
  });

  const [isActionsOpen, setIsActionsOpen] = useState(false);

  const handleEditAudience = async (
    key: string,
    value: string | string[] | boolean
  ) => {
    const newConversation = {
      ...conversation,
      audience: { ...conversation.audience, [key]: value },
    };
    updateConversation(newConversation);
  };

  const handleDelete = async () => {
    confirm({
      title: "Delete conversation",
      description: `Are you sure you want to delete this conversation?`,
      onConfirm: async () => {
        try {
          await mutateAsync(conversation);
          const otherConversations = (recentConversations || []).filter(
            ({ _id }) => _id !== conversation._id
          );

          if (otherConversations.length !== 0) {
            navigate(`/conversations/${otherConversations[0]._id}/assistant`);
          } else {
            navigate(`/conversations`);
          }

          toast.success("Conversation deleted successfully");
        } catch {
          toast.error("Failed to delete conversation, please try again.");
        }
      },
    });
  };

  const actionItems: {
    Icon: JSX.Element;
    label: string;
    preset: ButtonPreset;
    onClick: () => void;
    disabled?: boolean;
    disabledTooltip?: string;
    dataCy?: string;
  }[] = [
    {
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
    },
  ];

  return (
    <Navbar>
      <ConversationNameEditor />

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
              className="bg-white p-2 absolute top-full right-0 border border-gray-100 rounded-md shadow-md"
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
        <SmartDefinitionToggle
          checked={conversation.audience.smart_definition !== false}
          onCheckedChange={() => {
            handleEditAudience(
              "smart_definition",
              conversation.audience.smart_definition === false ? true : false
            );
          }}
        />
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
  );
};

export default ConversationNavbar;
