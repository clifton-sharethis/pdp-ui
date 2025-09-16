import { z } from "zod";

import { datasourceSchema } from "./Datasource";
import { destinationSchema } from "./Destination";

export const ROLE_ADMIN = "ADMIN" as const;
export const ROLE_MEMBER = "MEMBER" as const;
export const AVAILABLE_ROLES = [ROLE_ADMIN, ROLE_MEMBER] as const;

export const STATUS_PENDING = "PENDING";
export const STATUS_ACCEPTED = "ACCEPTED";
export const AVAILABLE_STATUS = [STATUS_PENDING, STATUS_ACCEPTED] as const;

export const ROLE_OPTIONS = [
  {
    label: "Admin",
    value: ROLE_ADMIN,
  },
  {
    label: "Member",
    value: ROLE_MEMBER,
  },
];

export const STATUS_OPTIONS = [
  {
    label: "Pending",
    value: STATUS_PENDING,
  },
  {
    label: "Accepted",
    value: STATUS_ACCEPTED,
  },
];

export const OrganizationSchema = z.object({
  _id: z.string(),
  name: z.string(),
  logo: z.string().optional(),
  destinations: z.array(destinationSchema).optional(),
  features: z
    .array(
      z.object({
        name: z.string(),
        toggle: z.boolean(),
      })
    )
    .optional(),
  audienceFeatures: z
    .object({
      hasCountryRestrictions: z.boolean(),
      defaultCountries: z.array(z.string()),
      allowedCountries: z.array(z.string()),
    })
    .optional(),
  dataSources: z.array(datasourceSchema),
  defaultDataSource: datasourceSchema,
  taxonomyFeatures: z.object({
    enabled: z.boolean(),
  }).optional(),
  audienceDeliveryFields: z.array(
    z.object({
      name: z.string(),
      label: z.string(),
      defaultValue: z.string(),
      createdAt: z.string(),
      createdBy: z.string(),
      updatedAt: z.string(),
      updatedBy: z.string(),
    })
  ).optional(),
});

export const OrganizationRoleSchema = z.object({
  _id: z.string(),
  name: z.string(),
  role: z.enum(AVAILABLE_ROLES),
});

export const OrganizationInvitationSchema = z.object({
  _id: z.string(),
  invitedUser: z.string(),
  invitingUser: z.string(),
  name: z.string().optional(),
  organization: OrganizationRoleSchema,
  status: z.enum(AVAILABLE_STATUS),
  role: z.enum(AVAILABLE_ROLES),
  createdAt: z.date(),
  createdBy: z.object({
    _id: z.string(),
    email: z.string(),
    admin: z.boolean(),
  }),
  updatedAt: z.date(),
  updateBy: z.object({
    _id: z.string(),
    email: z.string(),
    admin: z.boolean(),
  }),
});

export type Organization = z.infer<typeof OrganizationSchema>;

export type OrganizationInvitation = z.infer<
  typeof OrganizationInvitationSchema
>;

export type OrganizationRole = z.infer<typeof OrganizationRoleSchema>;

export interface OrganizationInvitationCreate {
  invitedUser: string;
  organization: OrganizationRole;
}

export type Member = {
  _id: string;
  name: string;
  email: string;
  role: string;
  lastActive: string;
};

export type DeliveryCustomField = { 
  name: string;
  label: string; 
  defaultValue: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export const PendingInvitationSchema = z.object({
  _id: z.string(),
  invitedUser: z.string(),
  organization: OrganizationRoleSchema,
  invitingUser: z.string(),
  createdAt: z.date(),
});

export type PendingInvitation = z.infer<typeof PendingInvitationSchema>;
