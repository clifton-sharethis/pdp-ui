import { useAuth } from "../../contexts/Auth";

export const FreeTrialDenied = () => {
  const { logout } = useAuth();

  return (
    <div className="grid place-items-center flex-1">
      <div className="max-w-sm mx-auto space-y-4 pt-24">
        <p className="text-p text-center">
          Thank you for your interest in our platform. Unfortunately, after
          reviewing your request, we regret to inform you that we are unable to
          approve your access request at this time.{" "}
          <button
            onClick={logout}
            className="text-royal hover:underline font-semibold"
          >
            Back to login.
          </button>
        </p>
      </div>
    </div>
  );
};
