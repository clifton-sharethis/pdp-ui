import { OrganizationRole } from "./Organization";

export interface User {
  company: string;
  created_at: string;
  created_by: { _id: string; email: string } | null;
  email: string;
  phone: string;
  updated_at: string;
  updated_by: { _id: string; email: string } | null;
  _id: string;
  name: string;
  organizations: OrganizationRole[];
  currentOrganization?: OrganizationRole;
  freeTrialExpired?: boolean;
}
