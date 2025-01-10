import { useEffect, useState } from "react";

import Button from "./Button";
import DynamicInput from "./DynamicInput";
import { Input } from "./Input";
import { formatPhoneNumber } from "../lib/formatPhoneNumber";
import { countries } from "../models/Audience/constants";
import { EnterpriseRequest } from "../models/EnterpriseRequest";

interface Props {
  onSubmit: (form: EnterpriseRequest) => void;
  isLoading: boolean;
  error?: string;
  initialValues?: Partial<EnterpriseRequest>;
}

const EnterpriseRequestForm: React.FC<Props> = ({
  error,
  isLoading,
  onSubmit,
  initialValues,
}) => {
  const [form, setForm] = useState<EnterpriseRequest>({
    email: "",
    name: "",
    phone: "",
    jobTitle: "",
    companyName: "",
    country: "US",
    solutionOfInterest: "",
    specialRequirement: "",
  });

  useEffect(() => {
    if (initialValues) {
      setForm((prev) => ({ ...prev, ...initialValues }));
    }
  }, [initialValues]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.name === "phone") {
      setForm((prev) => ({
        ...prev,
        phone: formatPhoneNumber(event.target.value),
      }));

      return;
    }

    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleTextAreaChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleRequest = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form className="grid sm:grid-cols-2 gap-4 w-full" onSubmit={handleRequest}>
      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="text-small">Work Email</span>
        <Input
          type="email"
          name="email"
          placeholder="Type here"
          value={form.email || ""}
          onChange={handleInputChange}
          required
          disabled={initialValues !== undefined}
        />
      </label>

      {/* NAME */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Name</span>
        <Input
          type="text"
          name="name"
          minLength={3}
          placeholder="Type here"
          value={form.name || ""}
          onChange={handleInputChange}
          required
        />
      </label>

      {/* PHONE NUMBER */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Phone Number</span>
        <Input
          type="text"
          name="phone"
          placeholder="Type here"
          value={form.phone || ""}
          onChange={handleInputChange}
          minLength={10}
          required
        />
      </label>

      {/* Job title */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Job Title</span>
        <Input
          type="text"
          name="jobTitle"
          placeholder="Type here"
          value={form.jobTitle || ""}
          onChange={handleInputChange}
          required
          minLength={3}
        />
      </label>

      {/* Company name */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Company Name</span>
        <Input
          type="text"
          name="companyName"
          placeholder="Type here"
          value={form.companyName || ""}
          onChange={handleInputChange}
          required
        />
      </label>

      {/* Country */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Country</span>
        <select
          className="input"
          name="country"
          value={form.country || ""}
          onChange={(event) => {
            setForm((prev) => ({
              ...prev,
              country: event.target.value,
            }));
          }}
          required
        >
          {countries
            .filter((v) => v !== "Global")
            .map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
        </select>
      </label>

      {/* Solution of interest */}
      <label className="flex flex-col gap-2">
        <span className="text-small">Solution of Interest</span>
        <Input
          type="text"
          name="solutionOfInterest"
          placeholder="Type here"
          value={form.solutionOfInterest || ""}
          onChange={handleInputChange}
          required
        />
      </label>

      <label className="flex flex-col gap-2 sm:col-span-2">
        <span className="text-small">Any Special Requirement</span>
        <DynamicInput
          name="specialRequirement"
          placeholder="Type here"
          value={form.specialRequirement || ""}
          onChange={handleTextAreaChange as any}
          maxRows={4}
          className="input py-2"
        />
      </label>

      <div className="space-y-4 sm:col-span-2">
        <p className="text-small">
          By clicking &quot;Request Enterprise Plan&quot; you agree to our Terms
          and Conditions and confirm you have read our privacy policy.
        </p>

        {error && (
          <p className="my-2 text-red-700 text-small text-center">{error}</p>
        )}

        <Button
          type="submit"
          loading={isLoading}
          className="w-full"
          preset="yellow"
        >
          Request Enterprise Plan
        </Button>
      </div>
    </form>
  );
};

export default EnterpriseRequestForm;
