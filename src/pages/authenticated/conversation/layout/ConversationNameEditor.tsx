import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Loader2, Pencil } from "lucide-react";
import { useState, useRef, useLayoutEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { twMerge } from "tailwind-merge";

import { Input } from "@/components/Input";
import ShadcnButton from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useOnClickOutside from "@/hooks/useOnClickOutside";
import useRecentConversations from "@/hooks/useRecentConversations";
import { API } from "@/lib/services/api";
import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import {
  Conversation,
  Conversation as IConversation,
} from "@/models/Conversation";
import { getConversationQueryKey } from "@/queries/conversation";
import { useTaxonomyById } from "@/queries/taxonomy";

const DEFAULT_NAME = "New Conversation";

interface ConversationNameEditorProps {
  disabled?: boolean;
}

const ConversationNameEditor = ({
  disabled = false,
}: ConversationNameEditorProps) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;
  const taxonomy = useTaxonomyById(conversation?.taxonomy?._id || "");
  const taxonomyNode =
    taxonomy?.nodes[conversation?.taxonomy?.nodeId?.toString() || ""];

  const { updateConversationName } = useRecentConversations();

  const {
    mutateAsync: updateConversationMutation,
    isPending: isConversationPending,
  } = useMutation({
    mutationFn: (newConversation: Conversation) => {
      if (!conversationId) throw new Error("No conversation ID");
      return API.updateConversation(conversationId, newConversation);
    },
    mutationKey: ["conversation", conversationId],
    onSuccess: (newConversation) => {
      if (!newConversation || !conversationId) return;

      queryClient.setQueryData(getConversationQueryKey(conversationId), () => {
        return newConversation;
      });

      updateConversationName(conversationId, newConversation.name);
    },
  });

  const {
    mutateAsync: updateTaxonomyNodeMutation,
    isPending: isTaxonomyNodePending,
  } = useMutation({
    mutationFn: (nodeData: {
      taxonomyId: string;
      nodeId: number;
      name: string;
      parentId: number;
    }) => {
      return API.updateTaxonomyNode(nodeData);
    },
    mutationKey: ["taxonomyNode", taxonomyNode?.id],
    onSuccess: () => {
      // Invalidate taxonomy queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["taxonomy"] });
      queryClient.invalidateQueries({ queryKey: ["taxonomy-tree"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["recentConversations"] });
    },
  });

  const isPending = isConversationPending || isTaxonomyNodePending;

  const getParentPath = () => {
    if (!taxonomy || !taxonomyNode) return "";

    if (taxonomyNode.parentId === 0) return "";

    const parentNode = taxonomy.nodes[taxonomyNode.parentId.toString()];
    if (!parentNode) return "";

    return buildHierarchyPath(parentNode, taxonomy.nodes);
  };

  const parentPath = getParentPath();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [inputWidth, setInputWidth] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    if (taxonomyNode?.name) {
      // If conversation has taxonomy, use node name
      setName(taxonomyNode.name);
    } else if (conversation?.name) {
      // Otherwise use conversation name
      setName(conversation.name);
    }
  }, [conversation, taxonomyNode]);

  const handleStartEditing = () => {
    setIsEditing(true);

    if (inputRef.current) {
      inputRef.current.focus();
      const currentName = taxonomyNode?.name || conversation?.name;
      if (currentName === name) {
        inputRef.current.select();
      }
    }
  };

  const handleStopEditing = () => {
    setIsEditing(false);

    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleSaveName = async () => {
    const currentName = taxonomyNode?.name || conversation?.name;
    if (name === currentName) {
      handleStopEditing();
      return;
    }

    if (
      taxonomyNode &&
      conversation?.taxonomy?._id &&
      conversation?.taxonomy?.nodeId
    ) {
      // Update taxonomy node if conversation has taxonomy
      await updateTaxonomyNodeMutation({
        taxonomyId: conversation.taxonomy._id,
        nodeId: conversation.taxonomy.nodeId,
        name,
        parentId: taxonomyNode.parentId,
      });
    } else {
      // Update conversation name if no taxonomy
      const newConversation = {
        ...conversation,
        autogenerateName: false,
        name,
      } as IConversation;

      await updateConversationMutation(newConversation);
    }
    handleStopEditing();
  };

  const handleCancel = () => {
    const currentName =
      taxonomyNode?.name || conversation?.name || DEFAULT_NAME;
    setName(currentName);
    handleStopEditing();
  };

  const handleNavigateToTaxonomy = () => {
    if (conversation?.taxonomy?._id) {
      const navigationState = location.state as {
        fromTaxonomyFolder?: boolean;
        folderPath?: string;
      } | null;

      const referrerUrl = document.referrer;
      const currentOrigin = window.location.origin;
      const taxonomyId = conversation.taxonomy._id;

      const cameFromTaxonomyFolder =
        navigationState?.fromTaxonomyFolder ||
        (referrerUrl.startsWith(currentOrigin) &&
          referrerUrl.includes(`/taxonomy-management/${taxonomyId}/`) &&
          !referrerUrl.includes("/audience/"));

      if (cameFromTaxonomyFolder) {
        // Act like browser back button - go back to the folder we came from
        navigate(-1);
      } else {
        // Navigate to taxonomy root as before
        navigate(`/taxonomy-management/${taxonomyId}`);
      }
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === "Enter") {
      handleSaveName();
    }

    if (event.key === "Escape") {
      handleCancel();
    }
  };

  useLayoutEffect(() => {
    // Calculate size of input value based on name
    if (sizeRef.current && inputRef.current) {
      const size = sizeRef.current.getBoundingClientRect().width;
      setInputWidth(size);
    }
  }, [name]);

  useOnClickOutside(containerRef, handleCancel);

  return (
    <div data-cy="conversation-name-editor" className="relative flex-1">
      <span
        id="conversationSize"
        ref={sizeRef}
        className="invisible absolute top-[-999px] left-[-999px] whitespace-pre text-lg font-semibold"
      >
        {name}
      </span>
      <div
        className={twMerge(
          "flex items-center gap-3",
          disabled ? "cursor-default" : "cursor-text"
        )}
        ref={containerRef}
      >
        {conversation?.taxonomy?._id && (
          <ShadcnButton
            variant="icon"
            size="icon"
            onClick={handleNavigateToTaxonomy}
            className="text-elephant"
            title="Go to taxonomy"
          >
            <ArrowLeft className="h-4 w-4" />
          </ShadcnButton>
        )}
        {taxonomy && (
          <span className="text-lg font-semibold">
            {taxonomy.name}
            {parentPath && ` > ${parentPath}`} &gt;
          </span>
        )}
        <Input
          name="conversation-name"
          ref={inputRef}
          style={{
            minWidth: isEditing ? "160px" : "0px",
            width: inputWidth + (isEditing ? 16 : 0),
          }}
          className={twMerge(
            "z-10 h-[32px] border-none bg-transparent p-0 !text-lg font-semibold text-elephant transition-all max-md:!min-w-0 max-md:!w-full",
            disabled
              ? "cursor-default focus:outline-none focus:ring-0 focus:border-none"
              : "focus:underline focus:outline"
          )}
          value={name}
          onKeyDown={handleInputKeyDown}
          onChange={handleInputChange}
          onClick={disabled ? undefined : handleStartEditing}
          readOnly={disabled}
          tabIndex={disabled ? -1 : 0}
        />
        <div
          className="absolute top-[3px] left-0 z-0 grid overflow-hidden transition-[grid-template-columns]"
          style={{
            gridTemplateColumns: name.length === 0 ? "160px" : "0px",
          }}
        >
          <span className="pointer-events-none whitespace-pre text-lg font-semibold text-gray-400">
            {conversation?.name}
          </span>
        </div>
        {!disabled && (
          <ShadcnButton
            variant="icon"
            size="icon"
            className="text-elephant"
            onClick={isEditing ? handleSaveName : handleStartEditing}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isEditing ? (
              <Check className="h-4 w-4" />
            ) : (
              <Pencil className="h-4 w-4" />
            )}
          </ShadcnButton>
        )}
      </div>
    </div>
  );
};

export default ConversationNameEditor;
