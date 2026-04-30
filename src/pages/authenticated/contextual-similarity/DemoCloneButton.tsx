import Modal from "@/components/Modal";
import { Input } from "@/components/Input";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import {
  contextualSimilarityDetailFormToPayload,
  type ContextualSimilarityDetailForm,
} from "@/models/ContextualSimilarityModel";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

function getNewModelId(model: { id?: string; _id?: string }) {
  return model.id ?? model._id ?? "";
}

/** Demo-only: clone current detail form into a new model (name via modal). Toggle off in ContextualSimilarityDetailPage header. */
export function DemoCloneButton({ form }: { form: ContextualSimilarityDetailForm }) {
  const [open, setOpen] = useState(false);
  const [cloneName, setCloneName] = useState("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      const base = form.name.trim();
      setCloneName(base ? `${base} (copy)` : "Copy");
    }
  }, [open, form.name]);

  const mutation = useMutation({
    mutationFn: async (name: string) => {
      const body = contextualSimilarityDetailFormToPayload(form, {
        name: name.trim(),
      });
      return API.createContextualSimilarityModel(body);
    },
    onSuccess: (created) => {
      const newId = getNewModelId(created);
      void queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModels"],
      });
      toast.success("Demo clone created.");
      setOpen(false);
      if (newId) {
        navigate(`/contextual-similarity/${newId}`);
      }
    },
    onError: () => {
      toast.error("Could not create demo clone.");
    },
  });

  const handleConfirm = () => {
    const n = cloneName.trim();
    if (!n) {
      toast.error("Enter a name for the clone.");
      return;
    }
    mutation.mutate(n);
  };

  return (
    <>
      <Button variant="outline" type="button" onClick={() => setOpen(true)}>
        Demo Clone
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Demo clone — set name"
        description="Creates a new model with the same data as this page. Demo only."
        autoFocus
        footer={
          <>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              loading={mutation.isPending}
              disabled={mutation.isPending}
              onClick={handleConfirm}
            >
              Create clone
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="text-sm font-medium text-neutral-100" htmlFor="demo-clone-name">
            Name
          </label>
          <Input
            id="demo-clone-name"
            value={cloneName}
            onChange={(e) => setCloneName(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}
