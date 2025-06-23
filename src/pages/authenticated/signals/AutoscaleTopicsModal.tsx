import React, { useRef, useState } from "react";
import { toast } from "sonner";

import ActionBadge from "@/components/ActionBadge";
import InfoTooltip from "@/components/InfoTooltip";
import Modal, { ModalProps } from "@/components/Modal";
import SectionHeader from "@/components/SectionHeader";
import { Textarea } from "@/components/Textarea";
import ToggleButton from "@/components/ToggleButton";
import Button from "@/components/ui/ShadcnButton";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import { API } from "@/lib/services/api";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  keywords: string[];
  onApply: (topics: string[]) => void;
}

const sizeValues = [
  1000000, 2000000, 5000000, 10000000, 20000000, 30000000, 50000000,
];

const formatSize = (value: number): string => {
  return `${value / 1000000}M`;
};

const AutoscaleTopicsModal: React.FC<AutoscaleTopicsModalProps> = ({
  keywords,
  onApply,
  onOpenChange,
  ...props
}) => {
  const [description, setDescription] = useState("");
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);
  const [processId, setProcessId] = useState<string | null>(null);

  const confirm = useConfirmDialog();
  const pendingConfirmation = useRef(false);

  const hasChanges =
    description.trim() !== "" ||
    selectedSize !== null ||
    selectedTopics.length > 0;

  const handleTopicToggle = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleGenerateKeywords = async () => {
    if (!selectedSize) return;

    setAvailableTopics([]);

    try {
      const response = await API.processAutoscaling({
        size: selectedSize,
        keywords,
        description: description.trim(),
      });

      setProcessId(response._id);

      const intervalId = setInterval(async () => {
        try {
          const processStatus = await API.getAutoscallingProcess(response._id);

          if (processStatus.status === "finished") {
            setAvailableTopics(processStatus.topics || []);
            setProcessId(null);
            clearInterval(intervalId);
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
    setSelectedTopics(availableTopics);
  };

  const allTopicsSelected = selectedTopics.length === availableTopics.length;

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
          setSelectedSize(null);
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
      title="Autoscale Topics"
      wrapperClassName="max-w-2xl overflow-visible"
      contentClassName="flex flex-col gap-4"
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
          <Button onClick={handleApply} disabled={!hasChanges}>
            Apply
            {selectedTopics.length > 0 ? ` (${selectedTopics.length})` : ""}
          </Button>
        </>
      }
      {...props}
    >
      <p className="text-sm">
        By utilizing this feature, you can significantly broaden the range of
        topics you present, allowing you to cater to a wider array of interests
        and preferences within your audience
      </p>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium flex items-center gap-1">
          Description
          <InfoTooltip tooltip="A description what will help the AI to better choose the autoscale topics" />
        </span>
        <Textarea
          placeholder="E.g., Movie fans"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <fieldset className="border-0 p-0">
        <legend className="text-sm font-medium flex items-center gap-1 pb-2">
          Preferred Size
          <InfoTooltip tooltip="Select the preferred audience size for your campaign targeting" />
        </legend>
        <div className="flex flex-wrap gap-2">
          {sizeValues.map((value) => (
            <ToggleButton
              key={value}
              checked={selectedSize === value}
              onCheckedChange={(checked) =>
                setSelectedSize(checked ? value : null)
              }
              size="default"
            >
              {formatSize(value)}
            </ToggleButton>
          ))}
          <Button
            className="ml-auto bg-mint hover:bg-mint-50"
            onClick={handleGenerateKeywords}
            disabled={!selectedSize || processId !== null}
          >
            {processId !== null ? "Generating..." : "Generate"}
          </Button>
        </div>
      </fieldset>
      {availableTopics.length > 0 && (
        <fieldset className="border-0 p-0 pt-4 border-t border-solid">
          <SectionHeader
            variant="secondary"
            className="pb-2"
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
          <div className="flex flex-wrap gap-1.5">
            {availableTopics.map((topic) => (
              <ActionBadge
                key={topic}
                variant="suggested"
                selected={selectedTopics.includes(topic) ? "to-add" : undefined}
                onClick={() => handleTopicToggle(topic)}
              >
                {topic}
              </ActionBadge>
            ))}
          </div>
        </fieldset>
      )}
    </Modal>
  );
};

export default AutoscaleTopicsModal;
