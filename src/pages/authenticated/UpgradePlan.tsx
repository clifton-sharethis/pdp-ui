"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheckBig, Loader2 } from "lucide-react";
import { toast } from "sonner";

import EnterpriseInfo from "@/components/EnterpriseInfo";
import EnterpriseRequestForm from "@/components/EnterpriseRequestForm";
import Navbar from "@/components/Navbar";
import { API } from "@/lib/services/api";
import { EnterpriseRequest } from "@/models/EnterpriseRequest";

export const UpgradePlanLoggedIn = () => {
  const queryClient = useQueryClient();
  const enterpriseRequests = useQuery({
    queryKey: ["enterprise-requests"],
    queryFn: () => API.getEnterpriseRequests(),
  });
  const freeTrial = useQuery({
    queryKey: ["free-trials"],
    queryFn: () => API.getFreeTrials(),
  });
  const request = useMutation({
    mutationKey: ["request-free-trial"],
    mutationFn: (body: EnterpriseRequest) => API.postEnterpriseRequest(body),
    onSuccess: () => {
      toast.success("Your plan upgrade request is a success");
      queryClient.invalidateQueries({
        queryKey: ["enterprise-requests"],
      });
    },
    onError: () => {
      toast.error(
        "There was an error when trying to request your plan upgrade. Please contact support."
      );
    },
  });

  const handleRequest = async (form: EnterpriseRequest) => {
    request.mutate(form);
  };

  return (
    <div className="flex flex-col h-full">
      <Navbar>
        <h2 className="text-h5 sb">Upgrade Plan</h2>
      </Navbar>

      <div className="flex flex-1 max-md:flex-wrap">
        <EnterpriseInfo />

        <div className="max-md:w-full md:flex-1 px-4 bg-white py-24 pb-32">
          {freeTrial.isLoading || enterpriseRequests.isLoading ? (
            <div className="grid place-items-center py-8">
              <Loader2 className="text-royal animate-spin" size={48} />
            </div>
          ) : !enterpriseRequests.data?._id ? (
            <div className="max-w-md mx-auto">
              <h1 className="text-h3 sb text-gray-900 mb-8 text-center">
                Request Enterprise Plan
              </h1>
              {/* Add success message and request enterprise plans too */}
              <EnterpriseRequestForm
                error={
                  request.isError
                    ? "There was an error trying to request your plan. Please contact support."
                    : ""
                }
                isLoading={request.isPending}
                onSubmit={handleRequest}
                initialValues={freeTrial.data}
              />
            </div>
          ) : (
            <div className="space-y-8 pt-12 max-w-sm mx-auto text-center">
              <CircleCheckBig
                className="mx-auto text-royal"
                size={60}
                strokeWidth={2}
              />
              <p className="text-p text-center">
                Your request has been sent successfully. We will contact you
                soon.{" "}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
