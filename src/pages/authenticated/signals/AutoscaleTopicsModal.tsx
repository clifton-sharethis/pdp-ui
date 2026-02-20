import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Database, Info, Users } from "lucide-react";
import hash from "object-hash";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import ActionBadge from "@/components/ActionBadge";
import AnimatedDots from "@/components/AnimatedDots";
import AchievementFeedback from "@/components/autoscale/AchievementFeedback";
import { DEFAULT_PREFERRED_SIZE, QUICK_SELECT_OPTIONS } from "@/components/autoscale/constants";
import EmptyTopicsState from "@/components/autoscale/EmptyTopicsState";
import PreferredSizeInput from "@/components/autoscale/PreferredSizeInput";
import SizeComparisonDisplay from "@/components/autoscale/SizeComparisonDisplay";
import { Badge } from "@/components/Badge";
import Modal, { ModalProps } from "@/components/Modal";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/Skeleton";
import { Textarea } from "@/components/Textarea";
import { Progress } from "@/components/ui/Progress";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useAudienceSize from "@/hooks/useAudienceSize";
import useDatasourceSize from "@/hooks/useDatasourceSize";
import useProjectedAudienceSize from "@/hooks/useProjectedAudienceSize";
import { mergeKeywords } from "@/lib/keywordUtils";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { Conversation } from "@/models/Conversation";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  conversation?: Conversation;
  onApply: (topics: string[]) => void;
}

interface TopicWithSize {
  label: string;
  value: string;
  size: number;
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
  const initialDescriptionRef = useRef<string>("");
  const initialPreferredSizeRef = useRef<number>(DEFAULT_PREFERRED_SIZE);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const generatedForSizeRef = useRef<number>(0);

  // MARK: stores
  const confirm = useConfirmDialog();

  // MARK: state
  const [description, setDescription] = useState("");
  const [preferredSize, setPreferredSize] = useState<number>(
    DEFAULT_PREFERRED_SIZE
  );
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [availableTopics, setAvailableTopics] = useState<TopicWithSize[]>([]);
  const [processId, setProcessId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [stableFeedbackVariant, setStableFeedbackVariant] = useState<"info" | "success" | "warning">("info");

  // MARK: memos
  const hasChanges = useMemo(
    () =>
      description.trim() !== initialDescriptionRef.current.trim() ||
      preferredSize !== initialPreferredSizeRef.current ||
      selectedTopics.length > 0,
    [description, preferredSize, selectedTopics.length]
  );

  const allTopicsSelected = useMemo(
    () =>
      availableTopics.length > 0 &&
      selectedTopics.length === availableTopics.length,
    [selectedTopics.length, availableTopics.length]
  );

  const noTopicsSelected = useMemo(
    () => selectedTopics.length === 0,
    [selectedTopics.length]
  );

  const isPreferredSizeStale =
    hasGenerated && availableTopics.length > 0 && preferredSize !== generatedForSizeRef.current;

  // MARK: queries
  const { size: datasourceSize } = useDatasourceSize({ requireHistory: false });

  const { size: currentAudienceSize } = useAudienceSize({
    requireHistory: false,
    showToast: false,
  });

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

  const { projectedSize, isCalculating: isCalculatingSize } = useProjectedAudienceSize(
    conversation,
    "set_keywords",
    { additions: selectedTopics },
    { debounceMs: 300 }
  );

  // MARK: derived memos
  const effectiveFinalSize = useMemo(
    () =>
      selectedTopics.length > 0 ? projectedSize : (currentAudienceSize?.value || 0),
    [selectedTopics.length, projectedSize, currentAudienceSize?.value]
  );

  const achievementRate = useMemo(() => {
    if (preferredSize === 0) return 0;
    return (effectiveFinalSize / preferredSize) * 100;
  }, [effectiveFinalSize, preferredSize]);

  const feedbackVariant = useMemo(
    () =>
      selectedTopics.length === 0
        ? "info"
        : achievementRate >= 70 && effectiveFinalSize > (currentAudienceSize?.value || 0) * 1.01
          ? "success"
          : "warning",
    [selectedTopics.length, achievementRate, effectiveFinalSize, currentAudienceSize?.value]
  );

  // MARK: effects
  useEffect(
    function resetInitialState() {
      if (!open) {
        setDescription("");
        setPreferredSize(DEFAULT_PREFERRED_SIZE);
        setSelectedTopics([]);
        setAvailableTopics([]);
        setProcessId(null);
        setProgress(null);
        setHasGenerated(false);
        initialDescriptionRef.current = "";
        initialPreferredSizeRef.current = DEFAULT_PREFERRED_SIZE;
        generatedForSizeRef.current = 0;
      }
    },
    [open]
  );

  useEffect(
    function populateGeneratedDescription() {
      if (open && generatedDescriptionData?.description) {
        setDescription(generatedDescriptionData.description);
        initialDescriptionRef.current = generatedDescriptionData.description;
      }
    },
    [generatedDescriptionData, open]
  );

  useEffect(
    function showDescriptionGenerationError() {
      if (descriptionError) {
        toast.error(
          "Failed to generate description. You can enter it manually."
        );
      }
    },
    [descriptionError]
  );

  useEffect(
    function setSmartDefaultPreferredSize() {
      if (!open || !currentAudienceSize?.value) return;

      let smartDefault = DEFAULT_PREFERRED_SIZE;

      // If audience is smaller than 5M, default to 5M
      if (currentAudienceSize.value < DEFAULT_PREFERRED_SIZE) {
        smartDefault = DEFAULT_PREFERRED_SIZE;
      } else {
        // Otherwise, find the first option bigger than current audience
        const closestBigger = QUICK_SELECT_OPTIONS.find(
          (opt) => opt.value > currentAudienceSize.value
        );

        if (closestBigger) {
          smartDefault = closestBigger.value;
        } else {
          // Fallback to largest option if audience is already very large
          smartDefault = QUICK_SELECT_OPTIONS[QUICK_SELECT_OPTIONS.length - 1].value;
        }
      }

      setPreferredSize(smartDefault);
      initialPreferredSizeRef.current = smartDefault;
    },
    [open, currentAudienceSize?.value]
  );

  useEffect(
    function scrollToFeedbackAfterGeneration() {
      if (hasGenerated && availableTopics.length > 0) {
        feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    },
    [hasGenerated, availableTopics.length]
  );

  useEffect(
    function syncStableFeedbackVariant() {
      if (isCalculatingSize) return;

      // Small delay so rapid toggles (remove all → add all) cancel before the
      // intermediate "info" variant leaks through.
      const id = setTimeout(() => setStableFeedbackVariant(feedbackVariant), 150);
      return () => clearTimeout(id);
    },
    [isCalculatingSize, feedbackVariant]
  );

  // MARK: handlers
  const handleTopicToggle = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleGenerateKeywords = async () => {
    if (!preferredSize || !conversation || !datasourceSize?.value) return;

    setAvailableTopics([]);
    setSelectedTopics([]);

    try {
      setProgress(0);
      const response = await API.processAutoscaling({
        size: preferredSize,
        conversation,
        description: description.trim(),
      });

      setProcessId(response._id);

      const intervalId = setInterval(async () => {
        try {
          const processStatus = await API.getAutoscallingProcess(response._id);

          if (processStatus.status === "finished") {
            const transformedKeywords: TopicWithSize[] = (
              processStatus.topics || []
            ).map(({ name, sizes }) => {
              const titleCasedName = name
                .replace(/_/g, " ")
                .replace(/(?:^|\s)\w/g, (l) => l.toUpperCase());

              return {
                label: `${titleCasedName} ${formatHumanReadableNumber(
                  sizes.sharethis
                )}`,
                value: titleCasedName,
                size: sizes.sharethis,
              };
            });

            const uniqueValues = mergeKeywords(
              transformedKeywords.map((t) => t.value),
              []
            );
            const existingKeywords = new Set(
              (conversation?.audience?.keywords || []).map((k) =>
                k.toLowerCase().replace(/_/g, " ").trim()
              )
            );
            const deduplicatedTopics = uniqueValues
              .map((value) =>
                transformedKeywords.find((t) => t.value === value)
              )
              .filter((t): t is TopicWithSize => t !== undefined)
              .filter((t) => !existingKeywords.has(t.value.toLowerCase().trim()));

            deduplicatedTopics.sort((a, b) => b.size - a.size);
            setAvailableTopics(deduplicatedTopics);
            setSelectedTopics(deduplicatedTopics.map((t) => t.value));
            setProcessId(null);
            setProgress(null);
            setHasGenerated(true);
            generatedForSizeRef.current = preferredSize;
            clearInterval(intervalId);
          } else {
            setProgress(processStatus.progressPercentage);
          }
        } catch (error) {
          console.error("Error polling process:", error);
          toast.error("Failed to generate topics, please try again.");
          setProcessId(null);
          setProgress(null);
          clearInterval(intervalId);
        }
      }, 1000);
    } catch (error) {
      console.error("Error starting autoscaling process:", error);
      toast.error("Failed to start topic generation, please try again.");
      setProcessId(null);
      setProgress(null);
    }
  };

  const handleAddAllTopics = () => {
    setSelectedTopics(availableTopics.map(({ value }) => value));
  };

  const handleRemoveAllTopics = () => {
    setSelectedTopics([]);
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
          setPreferredSize(DEFAULT_PREFERRED_SIZE);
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

  // MARK: render
  return (
    <Modal
      wrapperClassName="max-w-4xl overflow-hidden sm:my-4 sm:max-h-[calc(100vh-2rem)]"
      contentClassName="flex flex-col gap-4 overflow-y-auto overscroll-contain px-0"
      title="AutoScale Topics"
      titleAppend={
        <div className="ml-2 flex flex-row gap-2 items-center">
          <Badge variant="gray" className="font-normal gap-1">
            <Users size={12} />
            Current Audience:
            <span className="font-medium">
              {formatHumanReadableNumber(currentAudienceSize?.value || 0)}
            </span>
          </Badge>
          <Badge variant="gray" className="font-normal gap-1">
            <Database size={12} />
            Data Source Size:
            <span className="font-medium">
              {formatHumanReadableNumber(datasourceSize?.value || 0)}
            </span>
          </Badge>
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
          <span className="text-sm font-medium flex items-center gap-2 flex-wrap">
            <span>Description</span>
            <Badge variant="gray" className="font-normal gap-1 rounded-md">
              <Info size={12} />
              Adding detailed descriptions helps generate topic suggestions
              and improves audience targeting
            </Badge>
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
                : "Describe your target audience and their interests..."
            }
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={
              (isGeneratingDescription && !descriptionError) ||
              processId !== null
            }
          />
        </label>

        <div className="flex items-end gap-4">
          <PreferredSizeInput
            className="flex-1"
            value={preferredSize}
            onChange={setPreferredSize}
            datasourceSize={datasourceSize?.value || 0}
            currentAudienceSize={currentAudienceSize?.value || 0}
            disabled={processId !== null || isGeneratingDescription}
          />

          <Button
            onClick={handleGenerateKeywords}
            disabled={
              !preferredSize || !datasourceSize?.value || processId !== null || isGeneratingDescription
            }
            loading={processId !== null}
          >
            {processId !== null ? "Generating Topics..." : "Generate Topics"}
          </Button>
        </div>

        {progress !== null && <Progress className="w-full" value={progress} />}
      </div>

      <fieldset className="border-0 p-0 pt-4 border-t border-solid flex flex-col">
        <SectionHeader
          variant="secondary"
          className="pb-2 px-4"
          labelClassName="text-sm font-medium text-gray-900"
          label="Suggested Topics"
          tooltip="AI-generated topics based on your description and audience preferences"
          statusText={`${selectedTopics.length} selected`}
          actions={[
            {
              id: "add-all",
              label: "Add all",
              variant: "link-royal",
              onClick: handleAddAllTopics,
              disabled: allTopicsSelected || availableTopics.length === 0,
            },
            {
              id: "remove-all",
              label: "Remove all",
              variant: "link-royal",
              onClick: handleRemoveAllTopics,
              disabled: noTopicsSelected,
            },
          ]}
        />
        <div className="flex flex-wrap gap-1.5 px-4 mb-2">
          {progress !== null ? (
            [
              "w-24", "w-36", "w-20", "w-32", "w-28", "w-20", "w-36", "w-24",
              "w-32", "w-20", "w-28", "w-36", "w-24", "w-32", "w-20", "w-28",
              "w-36", "w-24", "w-20", "w-32", "w-28", "w-36", "w-24", "w-20",
            ].map((width, index) => (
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
            <EmptyTopicsState className="w-full" />
          )}
        </div>

        {hasGenerated && availableTopics.length > 0 && (
          <>
            <SizeComparisonDisplay
              currentSize={currentAudienceSize?.value || 0}
              finalSize={effectiveFinalSize}
              preferredSize={preferredSize}
              isCalculating={isCalculatingSize}
              className={cn(
                "mx-4 mb-4 p-4 bg-neutral-600 rounded-lg transition-opacity duration-300",
                isPreferredSizeStale && "opacity-60"
              )}
            />

            <div ref={feedbackRef} className="px-4 pb-4">
              {isPreferredSizeStale ? (
                <div className="rounded-lg border p-4 bg-[#FFFCF3] border-neutral-400 text-neutral-700">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-700" />
                    <div>
                      <h4 className="font-semibold text-red-700">
                        Preferred size changed
                      </h4>
                      <p className="text-sm mt-1">
                        Re-generate topics for updated results based on your new
                        preferred size.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <AchievementFeedback
                  variant={stableFeedbackVariant}
                  preferredSize={preferredSize}
                />
              )}
            </div>
          </>
        )}
      </fieldset>
    </Modal>
  );
};

export default AutoscaleTopicsModal;
