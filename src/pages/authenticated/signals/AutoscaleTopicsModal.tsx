import React, { useState } from "react";

import ActionBadge from "@/components/ActionBadge";
import InfoTooltip from "@/components/InfoTooltip";
import Modal, { ModalProps } from "@/components/Modal";
import SectionHeader from "@/components/SectionHeader";
import { Textarea } from "@/components/Textarea";
import ToggleButton from "@/components/ToggleButton";
import { Conversation } from "@/models/Conversation";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  conversation: Conversation;
  onApply: (topics: string[]) => void;
}

const sizes = ["1M", "2M", "5M", "10M", "20M", "30M", "50M"];
const mockTopics = [
  "Technology",
  "Artificial Intelligence",
  "Machine Learning",
  "Web Development",
  "Mobile Apps",
  "Data Science",
  "Cloud Computing",
  "Cybersecurity",
];

const AutoscaleTopicsModal: React.FC<AutoscaleTopicsModalProps> = ({
  ...props
}) => {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);

  const handleTopicToggle = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleAddAllTopics = () => {
    setSelectedTopics(mockTopics);
  };

  const allTopicsSelected = selectedTopics.length === mockTopics.length;

  return (
    <Modal
      title="Autoscale Topics"
      wrapperClassName="max-w-2xl overflow-visible"
      contentClassName="flex flex-col gap-4"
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
        <Textarea placeholder="E.g., Movie fans" rows={4} />
      </label>
      <fieldset className="border-0 p-0">
        <legend className="text-sm font-medium flex items-center gap-1 pb-2">
          Preferred Size
          <InfoTooltip tooltip="Select the preferred audience size for your campaign targeting" />
        </legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <ToggleButton
              key={size}
              checked={selectedSize === size}
              onCheckedChange={(checked) =>
                setSelectedSize(checked ? size : null)
              }
              size="default"
            >
              {size}
            </ToggleButton>
          ))}
        </div>
      </fieldset>
      <fieldset className="border-0 p-0">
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
          {mockTopics.map((topic) => (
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
    </Modal>
  );
};

export default AutoscaleTopicsModal;
