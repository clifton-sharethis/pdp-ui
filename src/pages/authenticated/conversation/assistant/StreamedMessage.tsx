import { Check, Loader2 } from "lucide-react";
import { twMerge } from "tailwind-merge";

import { useConversationUIStore } from "../../../../contexts/Conversation";

function StreamedMessage() {
  const { streamedMessage } = useConversationUIStore();

  if (streamedMessage.steps.length === 0) {
    return null;
  }

  const maybeError = streamedMessage.steps.find(
    (step) => step.status === "error"
  );

  if (maybeError !== undefined) {
    return (
      <div className="p-4 text-p bg-red-50 border border-red-600 rounded-md w-full">
        {maybeError.message}
      </div>
    );
  }

  return (
    <div>
      {streamedMessage.steps.map((step, index) => (
        <div
          key={`streamed-message-${index}`}
          className="flex items-center gap-4 mt-2"
        >
          <div className="ml-16 px-4 py-3 rounded-md bg-neutral-600 text-neutral-200">
            <span className={twMerge(step.loading ? "animate-pulse" : "")}>
              {step.message}
            </span>
          </div>
          <div className="grid place-items-center h-10 w-10 bg-neutral-600 rounded-full text-neutral-200">
            {step.loading ? <Loader2 className="animate-spin" /> : <Check />}
          </div>
        </div>
      ))}
    </div>
  );
}

export default StreamedMessage;
