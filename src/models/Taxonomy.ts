import { z } from "zod";

export const TaxonomyNodeSchema = z.object({
  id: z.number(),
  name: z.string(),
  parentId: z.number(),
  type: z.enum(["folder", "conversation"]),
  conversationId: z.string().optional(),
  createdBy: z.union([z.string(), z.object({ email: z.string() })]).optional(),
  updatedAt: z.string().optional(),
});

export const TaxonomySchema = z.object({
  _id: z.string(),
  name: z.string(),
  nextNodeId: z.number(),
  nodes: z.record(z.string(), TaxonomyNodeSchema),
  organizationId: z.string(),
  tree: z.array(z.any()),
  treeNeedsRebuild: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  createdBy: z.object({
    email: z.string(),
    _id: z.string().optional(),
  }).optional(),
});

export type TaxonomyNode = z.infer<typeof TaxonomyNodeSchema>;
export type Taxonomy = z.infer<typeof TaxonomySchema>;

export interface TreeNode {
  id: number;
  name: string;
  parentId: number; // Note: tree structure uses parentId, not parent_id
  type: "folder" | "conversation";
  conversationId?: string; // Note: tree structure uses conversationId, not conversation_id
  children: TreeNode[];
  createdBy?: { email: string; _id: string };
  updatedAt?: string;
}

export interface ActiveDelivery {
  status: "active";
  destinations: Array<{
    _id: string;
    name: string;
    externalId: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveConversation {
  _id: string;
  name: string;
  activeDeliveries: ActiveDelivery[];
}

export interface TaxonomyDeletionValidationResponse {
  isDeletable: boolean;
  activeConversations?: ActiveConversation[];
}

export interface SelectedDestination {
  _id: string;
  name: string;
  slug: string;
}

export interface UpdateTaxonomyConversationDeliveryParams {
  conversationId: string;
  deliveryKey: string;
  destinations?: SelectedDestination[];
  countries?: string[];
  api_integration_fields?: Record<string, unknown>;
}

export interface UpdateTaxonomyConversationDeliveryResponse {
  _id: string;
  status: string;
  destinations: SelectedDestination[];
  countries: string[];
  api_integration_fields: Record<string, unknown>;
  updated_at: string;
}
