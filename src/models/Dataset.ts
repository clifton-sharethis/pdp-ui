import { z } from "zod";

export const DatasetSchema = z.object({
  _id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.string(),
  scoringDataset: z.string().optional(),
  customAttributeName: z.string().optional(), // deprecated
  modelName: z.string().optional(),
  suppressSeed: z.boolean().optional(),
  turbo: z.boolean().optional(),
  customAttributeSize: z.number().optional(), // deprecated
  columns: z.array(
    z.object({
      name: z.string(),
      type: z.string(),
      description: z.string(),
    })
  ),
  history: z.array(
    z.object({
      timeStamp: z.string(),
      status: z.string(),
      size: z.union([z.number(), z.string()]).optional(),
      dataType: z.string(),
      overlapIdentifier: z.string().optional(),
      overlapMatchRate: z.number().optional(),
      overlapRecordsReceived: z.number().optional(),
      overlapTotalUniqueIds: z.number().optional(),
      overlapTotalRecords: z.number().optional(),
      samplingRatio: z.number().optional(),
      uploadTime: z.string(),
      updatedBy: z.string(),
    })
  ),
  taxonomyData: z
    .array(
      z.object({
        taxonomy: z.string(),
        modelName: z.string(),
        seedId: z.string(),
        segmentName: z.string().optional(), // deprecated
        segmentId: z.string().optional(), // deprecated
        size: z.string(),
      })
    )
    .optional(),
  roles: z
    .array(
      z.object({
        role: z.enum(["admin", "editor", "viewer"]),
        name: z.string(),
        email: z.string(),
      })
    )
    .optional(),
  s3StorageLocation: z.string(),
  accessKey: z.string().optional(),
  secretKey: z.string().optional(),
  createdBy: z.object({
    email: z.string(),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
  metadata: z
    .object({
      modelReportsGenerated: z.record(z.string(), z.boolean()).optional(),
    })
    .passthrough()
    .optional(),
  sourcePartner: z.string().optional(),
  seedData: z
    .array(
      z.object({
        datasetId: z.string(),
        key: z.string(),
        name: z.string(),
        orgId: z.string(),
        orgName: z.string(),
        seedId: z.string(),
      })
    )
    .optional(),
});

export type Dataset = z.infer<typeof DatasetSchema>;
