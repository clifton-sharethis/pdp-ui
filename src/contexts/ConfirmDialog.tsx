import React from "react";

import ConfirmDialog from "../components/ConfirmDialog";

interface ConfirmOptions {
  title: string;
  description: string;
  onConfirm: () => Promise<void> | void;
  onCancel?: () => void;
}

const ConfirmDialogContext = React.createContext<
  (options: ConfirmOptions) => void
>(() => {});

export const ConfirmDialogProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [isLoading, setIsLoading] = React.useState(false);
  const [confirmationState, setConfirmationState] =
    React.useState<ConfirmOptions | null>(null);

  const openDialog = (options: ConfirmOptions) => {
    setConfirmationState(options);
  };

  const handleClose = () => {
    confirmationState?.onCancel?.();
    setConfirmationState(null);
  };

  const handleSubmit = async () => {
    const confirm = confirmationState?.onConfirm();

    setIsLoading(true);

    await Promise.resolve(confirm).finally(() => {
      setIsLoading(false);
    });

    setConfirmationState(null);
  };

  return (
    <>
      <ConfirmDialogContext.Provider value={openDialog}>
        {children}
      </ConfirmDialogContext.Provider>

      {confirmationState && (
        <ConfirmDialog
          open={Boolean(confirmationState)}
          onClose={handleClose}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          {...confirmationState}
        />
      )}
    </>
  );
};

export const useConfirmDialog = () => React.useContext(ConfirmDialogContext);
