import React, { useState } from "react";

import InfoTooltip from "@/components/InfoTooltip";
import Modal, { ModalProps } from "@/components/Modal";
import { Textarea } from "@/components/Textarea";
import ToggleButton from "@/components/ToggleButton";
import { Conversation } from "@/models/Conversation";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  conversation: Conversation;
  onApply: (topics: string[]) => void;
}

const sizes = ["1M", "2M", "5M", "10M", "20M", "30M", "50M"];

const AutoscaleTopicsModal: React.FC<AutoscaleTopicsModalProps> = ({
  ...props
}) => {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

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
    </Modal>
  );
};

export default AutoscaleTopicsModal;
