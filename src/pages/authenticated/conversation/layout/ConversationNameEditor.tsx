import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Loader2, Pencil } from "lucide-react";
import { useState, useRef, useLayoutEffect } from "react";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";

import { Input } from "@/components/Input";
import ShadcnButton from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useOnClickOutside from "@/hooks/useOnClickOutside";
import useRecentConversations from "@/hooks/useRecentConversations";
import { API } from "@/lib/services/api";
import {
  Conversation,
  Conversation as IConversation,
} from "@/models/Conversation";
import { getConversationQueryKey } from "@/queries/conversation";

const DEFAULT_NAME = "New Conversation";

const ConversationNameEditor = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: conversation } = useCurrentConversation();
  const conversationId = conversation?._id;

  const { updateConversationName } = useRecentConversations();

  const { mutateAsync, isPending } = useMutation({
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

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [inputWidth, setInputWidth] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    if (conversation?.name) {
      setName(conversation.name);
    }
  }, [conversation]);

  const handleStartEditing = () => {
    setIsEditing(true);

    if (inputRef.current) {
      inputRef.current.focus();
      if (conversation?.name === name) {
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
    if (name === conversation?.name) {
      handleStopEditing();
      return;
    }

    const newConversation = {
      ...conversation,
      autogenerateName: false,
      name,
    } as IConversation;

    await mutateAsync(newConversation);
    handleStopEditing();
  };

  const handleCancel = () => {
    setName(conversation?.name || DEFAULT_NAME);
    handleStopEditing();
  };

  const handleNavigateToTaxonomy = () => {
    if (conversation?.taxonomy?._id) {
      navigate(`/taxonomy-management/${conversation.taxonomy._id}`);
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
      <div className="flex cursor-text items-center gap-3" ref={containerRef}>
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
        <Input
          name="conversation-name"
          ref={inputRef}
          style={{
            minWidth: isEditing ? "160px" : "0px",
            width: inputWidth + (isEditing ? 16 : 0),
          }}
          className={twMerge(
            "z-10 h-[32px] border-none bg-transparent p-0 !text-lg font-semibold text-elephant transition-all focus:underline focus:outline max-md:!min-w-0 max-md:!w-full"
          )}
          value={name}
          onKeyDown={handleInputKeyDown}
          onChange={handleInputChange}
          onClick={handleStartEditing}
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
      </div>
    </div>
  );
};

export default ConversationNameEditor;
