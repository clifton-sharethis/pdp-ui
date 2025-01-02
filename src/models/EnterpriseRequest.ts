import { PlanRequest } from "./PlanRequest";

export type EnterpriseRequest = {
  email: string;
  _id?: string;
  specialRequirement: string;
} & PlanRequest;
