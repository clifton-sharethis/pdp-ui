import { useQuery } from "@tanstack/react-query";
import hash from "object-hash";
import React, { useRef, useState, useEffect, useMemo } from "react";
import { toast } from "sonner";

import ActionBadge from "@/components/ActionBadge";
import AnimatedDots from "@/components/AnimatedDots";
import DatasourceSize from "@/components/DatasourceSize";
import InfoTooltip from "@/components/InfoTooltip";
import Modal, { ModalProps } from "@/components/Modal";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/Skeleton";
import Slider from "@/components/Slider";
import { Textarea } from "@/components/Textarea";
import { Progress } from "@/components/ui/Progress";
import Button from "@/components/ui/ShadcnButton";
import UsersSize from "@/components/UsersSize";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useAudienceSize from "@/hooks/useAudienceSize";
import useDatasourceSize from "@/hooks/useDatasourceSize";
import { mergeKeywords } from "@/lib/keywordUtils";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Conversation } from "@/models/Conversation";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  conversation?: Conversation;
  onApply: (topics: string[]) => void;
}

const AutoscaleTopicsModal: React.FC<AutoscaleTopicsModalProps> = ({
  conversation,
  open,
  onApply,
  onOpenChange,
  ...props
}) => {
  // MARK: resources
  const pendingConfirmation = useRef(false);

  // MARK: stores
  const confirm = useConfirmDialog();

  // MARK: queries
  const { size: audienceSize, isSizeLoading: isLoadingAudienceSize } =
    useAudienceSize({ requireHistory: false });
  const { size: datasourceSize, isSizeLoading: isLoadingDatasourceSize } =
    useDatasourceSize({ requireHistory: false });

  const {
    data: generatedDescriptionData,
    isLoading: isGeneratingDescription,
    isError: descriptionError,
  } = useQuery({
    queryKey: [
      "autoscaling-description",
      conversation
        ? hash({
            history: conversation.history,
            audience: conversation.audience,
          })
        : null,
    ],
    queryFn: () => {
      if (!conversation) throw new Error("Conversation is required");
      return API.getAutoscallingDescription(conversation);
    },
    enabled: !!conversation?._id && !!open,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });

  // MARK: state
  const [description, setDescription] = useState("");
  const [sizePercentage, setSizePercentage] = useState<number>(0);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [availableTopics, setAvailableTopics] = useState<
    { label: string; value: string }[]
  >([]);
  const [processId, setProcessId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  // MARK: memos
  const isLoadingSizes = useMemo(
    () => isLoadingAudienceSize || isLoadingDatasourceSize,
    [isLoadingAudienceSize, isLoadingDatasourceSize]
  );

  const increasedSize = useMemo(() => {
    if (!audienceSize?.value || !datasourceSize?.value) return 0;
    return (
      (audienceSize?.value ?? 0) +
      (sizePercentage / 100) *
        ((datasourceSize?.value ?? 0) - (audienceSize?.value ?? 0))
    );
  }, [audienceSize?.value, datasourceSize?.value, sizePercentage]);

  const hasChanges = useMemo(
    () =>
      description.trim() !== "" ||
      sizePercentage !== 0 ||
      selectedTopics.length > 0,
    [description, sizePercentage, selectedTopics.length]
  );

  const allTopicsSelected = useMemo(
    () => selectedTopics.length === availableTopics.length,
    [selectedTopics.length, availableTopics.length]
  );

  // MARK: effects
  useEffect(
    function resetInitialState() {
      if (!open) {
        setDescription("");
        setSizePercentage(0);
        setSelectedTopics([]);
        setAvailableTopics([]);
        setProcessId(null);
        setProgress(null);
      }
    },
    [open]
  );

  useEffect(
    function populateGeneratedDescription() {
      if (open && generatedDescriptionData?.description) {
        setDescription(generatedDescriptionData.description);
      }
    },
    [generatedDescriptionData, open]
  );

  useEffect(
    function handleDescriptionGenerationError() {
      if (descriptionError) {
        toast.error(
          "Failed to generate description. You can enter it manually."
        );
      }
    },
    [descriptionError]
  );

  // MARK: handlers
  const handleTopicToggle = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleGenerateKeywords = async () => {
    if (
      !sizePercentage ||
      !conversation ||
      !datasourceSize?.value ||
      !audienceSize?.value
    )
      return;

    setAvailableTopics([]);

    try {
      setProgress(0);
      const response = await API.processAutoscaling({
        size: increasedSize,
        conversation,
        description: description.trim(),
      });

      setProcessId(response._id);

      const intervalId = setInterval(async () => {
        try {
          const processStatus = await API.getAutoscallingProcess(response._id);

          if (processStatus.status === "finished") {
            const transformedKeywords = (processStatus.topics || []).map(
              ({ name, sizes }) => {
                const titleCasedName = name
                  .replace(/_/g, " ")
                  .replace(/(?:^|\s)\w/g, (l) => l.toUpperCase()); //convert snake_case to Title Case

                return {
                  label: `${titleCasedName} ${formatHumanReadableNumber(
                    sizes.sharethis
                  )}`,
                  value: titleCasedName,
                };
              }
            );

            const uniqueValues = mergeKeywords(
              transformedKeywords.map((t) => t.value),
              []
            );
            const deduplicatedTopics = uniqueValues
              .map((value) =>
                transformedKeywords.find((t) => t.value === value)
              )
              .filter(
                (t): t is { label: string; value: string } => t !== undefined
              );

            setAvailableTopics(deduplicatedTopics);
            setProcessId(null);
            setProgress(null);
            clearInterval(intervalId);
          } else {
            setProgress(processStatus.progressPercentage);
          }
        } catch (error) {
          console.error("Error polling process:", error);
          toast.error("Failed to generate topics, please try again.");
          setProcessId(null);
          clearInterval(intervalId);
        }
      }, 1000);
    } catch (error) {
      console.error("Error starting autoscaling process:", error);
      toast.error("Failed to start topic generation, please try again.");
      setProcessId(null);
    }
  };

  const handleAddAllTopics = () => {
    setSelectedTopics(availableTopics.map(({ value }) => value));
  };

  const handleCancel = () => {
    if (hasChanges) {
      pendingConfirmation.current = true;
      confirm({
        title: "Unsaved changes",
        description:
          "You have unsaved changes. Are you sure you want to discard them?",
        onConfirm: () => {
          pendingConfirmation.current = false;
          setDescription("");
          setSizePercentage(0);
          setSelectedTopics([]);
          onOpenChange?.(false);
        },
        onCancel: () => {
          pendingConfirmation.current = false;
        },
      });
    } else {
      onOpenChange?.(false);
    }
  };

  const handleApply = () => {
    onApply(selectedTopics);
    onOpenChange?.(false);
  };

  return (
    <Modal
      wrapperClassName="max-w-2xl overflow-hidden sm:h-screen"
      contentClassName="flex flex-col gap-4 overflow-hidden px-0 flex-1 min-h-0"
      title="Autoscale Topics"
      titleAppend={
        <div className="ml-2 flex flex-row gap-2 items-center bg-gray-300 rounded-full px-2 py-0.5 text-xs font-normal">
          Data Source Size:
          <DatasourceSize iconSize={12} />
        </div>
      }
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          if (pendingConfirmation.current) {
            return;
          }
          if (hasChanges) {
            handleCancel();
            return;
          }
        }
        onOpenChange?.(open);
      }}
      footer={
        <>
          <Button
            variant="outline"
            className="border-none"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button onClick={handleApply} disabled={!selectedTopics.length}>
            Apply
            {selectedTopics.length > 0 ? ` (${selectedTopics.length})` : ""}
          </Button>
        </>
      }
      {...props}
    >
      <div className="flex flex-col gap-4 mx-4">
        <p className="text-sm">
          By utilizing this feature, you can significantly broaden the range of
          topics you present, allowing you to cater to a wider array of
          interests and preferences within your audience
        </p>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium flex items-center gap-1 justify-between">
            <div className="flex items-center gap-1">
              Description
              <InfoTooltip tooltip="A description what will help the AI to better choose the autoscale topics" />
            </div>
            {isGeneratingDescription && (
              <AnimatedDots isActive className="text-sm text-royal">
                Autogenerating description
              </AnimatedDots>
            )}
          </span>
          <Textarea
            className={
              isGeneratingDescription && !descriptionError
                ? "opacity-50 cursor-not-allowed"
                : ""
            }
            placeholder={
              isGeneratingDescription
                ? "Autogenerating a description..."
                : "E.g., Movie fans"
            }
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={
              (isGeneratingDescription && !descriptionError) ||
              processId !== null
            }
          />
        </label>
        <fieldset className="border-0 p-0">
          <legend className="text-sm font-medium flex items-center gap-1 pb-2">
            Preferred Size
            <InfoTooltip tooltip="Select the preferred audience size for your campaign targeting" />
            <div className="ml-2 flex flex-row gap-2 items-center bg-neutral-500 text-royal-100 rounded-full px-2 py-0.5 text-xs font-normal">
              <UsersSize value={increasedSize} loading={isLoadingSizes} />
            </div>
          </legend>
          <div className="flex flex-row gap-4">
            <div className="w-full flex flex-row items-center gap-2 text-sm font-medium text-neutral-200 my-1">
              <span className={cn({ "text-neutral-300": processId !== null })}>
                0%
              </span>
              <Slider
                disabled={processId !== null}
                value={[sizePercentage]}
                onValueChange={(newValue) => setSizePercentage(newValue[0])}
                min={0}
                max={100}
              />
              <span className={cn({ "text-neutral-300": processId !== null })}>
                100%
              </span>
            </div>
            <Button
              className="ml-auto"
              onClick={handleGenerateKeywords}
              disabled={!sizePercentage || processId !== null}
              loading={processId !== null}
            >
              {processId !== null ? "Generating..." : "Generate"}
            </Button>
          </div>
          {progress !== null ? (
            <Progress className="w-full mt-4" value={progress} />
          ) : (
            <div className="mt-4 h-2"></div>
          )}
        </fieldset>
      </div>
      <fieldset className="border-0 p-0 pt-4 border-t border-solid flex-1 min-h-0 flex flex-col">
        <SectionHeader
          variant="secondary"
          className="pb-2 px-4"
          labelClassName="text-sm font-medium text-gray-900"
          label="Autoscale Topics"
          tooltip="AI-generated topics based on your description and audience preferences"
          statusText={`${selectedTopics.length} selected`}
          actions={[
            {
              id: "add-all",
              label: "Add all topics",
              onClick: handleAddAllTopics,
              disabled: allTopicsSelected,
            },
          ]}
        />
        <div className="flex flex-wrap gap-1.5 shrink-1 grow-0 overflow-y-auto min-h-0 px-4 mb-auto">
          {progress !== null ? (
            Array(6)
              .fill(["w-20", "w-32", "w-24", "w-36", "w-24", "w-28", "w-32"])
              .flat()
              .map((width, index) => (
                <Skeleton key={index} className={`h-7 ${width}`} />
              ))
          ) : availableTopics?.length ? (
            availableTopics.map(({ value, label }) => (
              <ActionBadge
                key={value}
                className="h-6"
                variant="suggested"
                selected={selectedTopics.includes(value) ? "to-add" : undefined}
                onClick={() => handleTopicToggle(value)}
              >
                {label}
              </ActionBadge>
            ))
          ) : (
            <div className="text-sm text-neutral-300">
              No topics available yet
            </div>
          )}
        </div>
      </fieldset>
    </Modal>
  );
};

export default AutoscaleTopicsModal;
