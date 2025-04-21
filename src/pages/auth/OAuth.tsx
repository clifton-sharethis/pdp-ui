import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { getNextAuthStep, useAuth } from "@/contexts/Auth";
import { API } from "@/lib/services/api";

export const OAuth = () => {
  const navigate = useNavigate();
  const { handleSuccessfulAuth } = useAuth();

  const { data: apaToken } = useQuery({
    queryKey: ["apa_token"],
    queryFn: () => API.getSelf(),
  });

  useEffect(() => {
    const handleAuth = async () => {
      if (apaToken) {
        try {
          const user = await handleSuccessfulAuth(apaToken.email);
          if (user) {
            const nextStep = await getNextAuthStep(user);
            navigate(nextStep);
          } else {
            throw new Error("No user found");
          }
        } catch {
          toast.error("There was an error logging in, please try again");
          navigate("/login");
        }
      }
    };

    handleAuth();
  }, [apaToken, handleSuccessfulAuth, navigate]);

  return (
    <div className="w-screen h-screen grid place-items-center">
      <Loader2 className="animate-spin text-royal" />
    </div>
  );
};
