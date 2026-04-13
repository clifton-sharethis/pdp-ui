import { Dialog, Transition } from "@headlessui/react";
import React from "react";

import Button, { type ButtonPreset } from "./Button";

const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  onSubmit: () => void;
  onClose: () => void;
  isLoading?: boolean;
  confirmLabel?: string;
  confirmPreset?: ButtonPreset;
}> = ({
  open,
  title,
  description,
  onSubmit,
  onClose,
  isLoading,
  confirmLabel = "Confirm",
  confirmPreset = "royal",
}) => {
  return (
    <Transition appear show={open}>
      <Dialog
        open={open}
        onClose={onClose}
        className="fixed inset-0 z-50 overflow-y-auto"
        data-cy="confirm-dialog"
      >
        <div className="flex items-center justify-center min-h-screen">
          <Transition.Child
            enter="ease-out duration-300 transition-all"
            enterFrom="opacity-0"
            enterTo="opacity-100 "
            leave="ease-in duration-200 transition-all"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Dialog.Overlay
              onClick={onClose}
              className="fixed inset-0 bg-black bg-opacity-30"
            />
          </Transition.Child>

          <Transition.Child
            enter="ease-out duration-300"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel className="w-full max-w-md p-6 bg-white rounded-md shadow-lg transform transition-all">
              <Dialog.Title className="text-lg font-semibold">
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-gray-600">
                {description?.split("\n").map((line, index) => (
                  <React.Fragment key={index}>
                    {line}
                    <br />
                  </React.Fragment>
                ))}
              </Dialog.Description>

              <div className="mt-4 flex justify-end gap-3">
                <Button
                  data-cy="confirm-dialog-cancel"
                  preset="ghost"
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button
                  data-cy="confirm-dialog-submit"
                  preset={confirmPreset}
                  onClick={onSubmit}
                  loading={isLoading}
                >
                  {confirmLabel}
                </Button>
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  );
};

export default ConfirmDialog;
