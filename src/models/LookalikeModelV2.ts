export type LookalikeModelV2Status =
  | "created"
  | "processing"
  | "models_scored"
  | "deleting"
  | "deleted";

export type LookalikeModelV2 = {
  _id: string;
  name: string;
  status: LookalikeModelV2Status | string;
  category: "Single Seed Data" | "Multi Seed Data" | string;
  datasetId?: string;
  seedId?: string;
  modelKey?: string;
  orgId?: string;
  orgName?: string;
  organizationId?: string;
  batchId?: string;
  conversationId?: string;
  suppressSeed?: boolean;
  turbo?: boolean;
  dataSource?: { _id?: string; status?: string };
  insights?: Record<string, LookalikeInsightEntry[]>;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  createdBy?: { email?: string } | null;
  updatedAt?: string;
  updatedBy?: { email?: string } | null;
};

export type LookalikeInsightEntry = {
  value: string;
  metric?: string;
  viewMode?: string;
  sortBy?: string;
  sortDir?: string;
  title?: string;
  description?: string;
  interval?: string;
  selectedKeys?: string[];
};

export type LookalikeModelBatch = {
  _id: string;
  name: string;
  status: string;
  datasetId?: string;
  lookalikeModelIds?: string[];
  taxonomyIds?: string[];
  organizationId?: string;
  suppressSeed?: boolean;
  createdAt?: string;
  createdBy?: { email?: string } | null;
  updatedAt?: string;
  updatedBy?: { email?: string } | null;
};

export type LookalikeModelDeliveryV2 = {
  _id: string;
  name?: string;
  status?: string;
  lookalikeModelId?: string;
  modelKey?: string;
  datasetId?: string;
  seedId?: string;
  modelName?: string;
  percentile?: number;
  countries?: string[];
  conversationId?: string;
  organizationId?: string;
  createdAt?: string;
  createdBy?: { email?: string } | null;
  updatedAt?: string;
  updatedBy?: { email?: string } | null;
};
