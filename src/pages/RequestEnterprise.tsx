import { useState } from "react";
import { Link } from "react-router";
import { useNavigate } from "react-router";

import EnterpriseInfo from "../components/EnterpriseInfo";
import EnterpriseRequestForm from "../components/EnterpriseRequestForm";
import Footer from "../components/Footer";
import Logo from "../components/Logo";
import { API } from "../lib/services/api";
import { EnterpriseRequest } from "../models/EnterpriseRequest";

export const RequestEnterprise = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRequest = async (form: EnterpriseRequest) => {
    if (form.email.endsWith("@gmail.com")) {
      window.alert("This email is not authorized. Please use a work email.");
      return;
    }

    setIsLoading(true);
    try {
      await API.postEnterpriseRequest(form);
      navigate("/request-enterprise-success");
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full">
      <div className="flex flex-1 max-md:flex-wrap">
        <EnterpriseInfo />

        <div className="max-md:w-full md:flex-1 px-4 bg-white py-12 pb-32">
          <Logo className="mx-auto mb-12" />
          <div className="max-w-md mx-auto">
            <h1 className="text-h3 sb text-gray-900 mb-2 text-center">
              Request Enterprise Plan
            </h1>
            <p className="text-p mb-6 text-center max-w-sm mx-auto">
              Let&apos;s start with some informations that we need about you and
              your career.
            </p>

            <EnterpriseRequestForm
              onSubmit={handleRequest}
              error={error}
              isLoading={isLoading}
            />

            <div className="flex flex-col items-center justify-center mt-10">
              <p className="text-p font-semibold">
                Already have an account?{" "}
                <Link className="text-royal hover:underline" to="/login">
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};
