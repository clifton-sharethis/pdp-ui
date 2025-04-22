import { z } from "zod";

export const DatasetSchema = z.object({
  _id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.string(),
  size: z.number().optional(),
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
      size: z.number(),
      dataType: z.string(),
      overlapIdentifier: z.string(),
      overlapMatchRate: z.number(),
      overlapRecordsReceived: z.number(),
      overlapTotalUniqueIds: z.number(),
      overlapTotalRecords: z.number(),
      samplingRatio: z.number(),
      uploadTime: z.string(),
      updatedBy: z.string(),
    })
  ),
  roles: z.array(
    z.object({
      role: z.enum(["admin", "editor", "viewer"]),
      name: z.string(),
      email: z.string(),
    })
  ),
  s3StorageLocation: z.string(),
  accessKey: z.string(),
  secretKey: z.string(),
  createdBy: z.object({
    email: z.string(),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Dataset = z.infer<typeof DatasetSchema>;
