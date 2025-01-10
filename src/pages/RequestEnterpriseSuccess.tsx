import { CircleCheckBig } from "lucide-react";
import { Link } from "react-router";

import Footer from "../components/Footer";
import Logo from "../components/Logo";

export const RequestEnterpriseSuccess = () => {
  return (
    <div className="flex flex-col flex-1 h-full">
      <div className="grid place-items-center flex-1">
        <div className="max-w-sm mx-auto space-y-4">
          <Logo className="mx-auto mb-8" />
          <CircleCheckBig
            className="mx-auto text-royal"
            size={60}
            strokeWidth={2}
          />
          <p className="text-p text-center">
            Your request has been sent successfully. We will contact you soon.{" "}
            <Link
              to="/login"
              className="text-royal hover:underline font-semibold"
            >
              Back to login.
            </Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
};
