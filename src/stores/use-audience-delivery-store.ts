import { create } from "@/lib/zustand-wrappers";

export type AudienceDeliveryForm = {
  name: string;
  tags: { label: string; value: string }[];
  destinations: { name: string; slug: string; _id: string }[];
};

export type AudienceDeliveryDeliveryField = {
  label: string;
  value: string;
};

export type AudienceDeliveryDraft = {
  form: AudienceDeliveryForm;
  fields: Record<string, string>;
  deliveryCustomFields: Record<string, AudienceDeliveryDeliveryField>;
};

type AudienceDeliveryState = {
  drafts: Record<string, AudienceDeliveryDraft>;
  setDraft: (conversationId: string, draft: AudienceDeliveryDraft) => void;
  clearDraft: (conversationId: string) => void;
};

export const useAudienceDeliveryStore = create<AudienceDeliveryState>((set) => ({
  drafts: {},
  setDraft: (conversationId, draft) =>
    set((state) => ({ drafts: { ...state.drafts, [conversationId]: draft } })),
  clearDraft: (conversationId) =>
    set((state) => {
      const next = { ...state.drafts };
      delete next[conversationId];
      return { drafts: next };
    }),
}));
