import { useState } from "react";

import Button from "@/components/Button";
import { Input } from "@/components/Input";
import { SSO } from "@/lib/services/sso";
import { validatePassword } from "@/lib/validatePassword";

const ChangePasswordForm = () => {
  const [form, setForm] = useState({
    previousPassword: "",
    password: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;

    setForm((prev) => ({
      ...prev,
      password: value,
    }));
  };

  const handlePasswordBlur = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    validate(value);
  };

  const validate = (password: string) => {
    const isValid = validatePassword(password);

    if (!isValid && password !== "") {
      setError(
        "Your password should have at least 8 characters, 1 small letter, 1 capital letter, 1 number and a symbol. Allowed symbols are !, @, #, $, %, ^, & and *."
      );
    }

    return isValid && password !== "";
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    setError("");
    event.preventDefault();

    if (form.confirmPassword !== form.password) {
      return setError("Passwords don't match");
    } else if (!validate(form.password)) {
      return;
    }

    setIsLoading(true);
    try {
      await SSO.changePassword({
        previousPassword: form.previousPassword,
        password: form.password,
      });
      setForm({
        previousPassword: "",
        password: "",
        confirmPassword: "",
      });
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message === "WEAK_PASSWORD") {
          setError(
            "Your password should have at least 8 characters, 1 small letter, 1 capital letter, 1 number and a symbol."
          );
          return;
        }

        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      className="border border-neutral-400 rounded-md flex p-6 flex-col gap-4"
      onSubmit={handleSave}
    >
      <h2 className="text-h4 sb">Change Password</h2>
      <label className="flex flex-col gap-2">
        <span className="text-small">Previous Password</span>
        <Input
          type="text"
          placeholder="Type here"
          name="previousPassword"
          value={form.previousPassword}
          onChange={handleInputChange}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-small">New Password *</span>
        <Input
          type="text"
          placeholder="Type here"
          name="newPassword"
          value={form.password}
          onChange={handlePasswordChange}
          onBlur={handlePasswordBlur}
          required
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-small">Confirm Password *</span>
        <Input
          type="text"
          placeholder="Type here"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleInputChange}
          required
        />
      </label>
      {error && <p className="text-red-700 text-small text-left">{error}</p>}
      <Button
        loading={isLoading}
        type="submit"
        className="self-end py-2"
        disabled={!(form.password.length > 0) && !error}
      >
        Change Password
      </Button>
    </form>
  );
};

export default ChangePasswordForm;
