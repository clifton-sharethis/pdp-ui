import { useState, useCallback, useEffect } from "react";

import ResponseForm from "./ResponseForm";
import Button from "../../../../components/Button";
import DynamicInput from "../../../../components/DynamicInput";
import InputContainer from "../../../../components/InputContainer";
import Modal, { ModalProps } from "../../../../components/Modal";
import deleteUndefinedProps from "../../../../lib/deleteUndefinedProps";

export interface ResponseFeedbackSubmission {
  reason: string;
}

export interface ResponseFeedbackModalProps extends ModalProps {
  title?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  conversationTrainingData?: any;
  onSubmit?: (data: ResponseFeedbackSubmission) => void;
}

const ARGUMENTS_EMPTY_MESSAGE = `There are no values for this parameter. Click "show all fields" if you wish to fill some value.`;

const ResponseFeedbackModal: React.FC<ResponseFeedbackModalProps> = (props) => {
  const { conversationTrainingData, open, onOpenChange, onSubmit } = props;
  const responseArguments =
    conversationTrainingData?.response_parameters?.arguments;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [targetResponse, setTargetResponse] = useState<any>({});

  useEffect(() => {
    if (open) {
      setTargetResponse(responseArguments);
    }
  }, [open, responseArguments]);

  const handleSubmit = useCallback(async () => {
    onOpenChange?.(false);
    const { ...trainingData } = conversationTrainingData;
    onSubmit?.({
      ...trainingData,
      response_parameters: {
        ...conversationTrainingData?.response_parameters,
        arguments: deleteUndefinedProps({
          ...conversationTrainingData?.response_parameters?.arguments,
          ...targetResponse,
        }),
      },
    });
  }, [onOpenChange, conversationTrainingData, onSubmit, targetResponse]);

  const paramSetColumnClassName = "flex flex-col gap-3 pb-16";

  return (
    <Modal className="text-neutral-200 !z-30" title="Give feedback" {...props}>
      <div className={paramSetColumnClassName}>
        <div className="flex flex-col gap-1">
          <h2 className="text-p sb">Reason</h2>
          <InputContainer className="w-full py-0">
            <DynamicInput
              className="bg-transparent py-1.5"
              rows={3}
              value={targetResponse?.reason}
              onChange={(e) =>
                setTargetResponse({
                  ...targetResponse,
                  reason: e.target.value,
                })
              }
            />
          </InputContainer>
        </div>
        <ResponseForm
          response={targetResponse}
          onChange={setTargetResponse}
          emptyMessage={ARGUMENTS_EMPTY_MESSAGE}
          fieldWrapper={(inputComponent, field) => (
            <div className="flex flex-col gap-1">
              <h2 className="text-p sb">{field.label}</h2>
              {inputComponent}
            </div>
          )}
        />
      </div>
      <div className="flex justify-end gap-2 items-center py-4 border-t bg-white absolute bottom-0 left-0 w-full px-4 rounded-b-xl">
        <Button preset="ghost" onClick={() => props.onOpenChange?.(false)}>
          Cancel
        </Button>
        <Button className="py-2" onClick={handleSubmit}>
          Submit
        </Button>
      </div>
    </Modal>
  );
};

export default ResponseFeedbackModal;
