import { CircleCheckBig } from "lucide-react";

import { useAuth } from "../../contexts/Auth";

export const FreeTrialSuccess = () => {
  const { logout } = useAuth();

  return (
    <div className="grid place-items-center flex-1">
      <div className="max-w-sm mx-auto space-y-4 pt-16">
        <CircleCheckBig
          className="mx-auto text-royal"
          size={60}
          strokeWidth={2}
        />
        <p className="text-p text-center">
          Your free trial request has been sent successfully. We will contact
          you soon.{" "}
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
