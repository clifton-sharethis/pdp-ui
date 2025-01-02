import { getNextAuthStep, useAuth } from "../../contexts/Auth";
import { useUserStore } from "../../stores/use-user-store";
import LoadingSpinner from "../../components/LoadingSpinner";
import { useNavigate, useSearchParams } from "react-router";
import { useEffect } from "react";
import { toast } from "sonner";

export const OAuth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setUser } = useUserStore();
  const { handleOauthCallback } = useAuth();

  useEffect(() => {
    const handleAuth = async () => {
      const token = searchParams.get("apa_token");
      if (token) {
        try {
          const user = await handleOauthCallback(token);
          setUser(user);

          const nextStep = await getNextAuthStep(user);
          navigate(nextStep);
        } catch (error) {
          toast.error("There was an error logging in, please try again");
          navigate("/");
        }
      }
    };

    handleAuth();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-screen h-screen grid place-items-center">
      <LoadingSpinner />
    </div>
  );
};

