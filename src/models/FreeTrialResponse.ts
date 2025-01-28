export type FreeTrialResponse = {
  name: string;
  phone: string;
  jobTitle: string;
  companyName: string;
  country: string;
  solutionOfInterest: string;
  status: "PENDING" | "APPROVED" | "REJECTED"
}

