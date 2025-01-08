import Button from "../../components/Button";
import { Input } from "../../components/Input";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { twMerge } from "tailwind-merge";
import { SSO } from "../../lib/services/sso";
import { validatePassword } from "../../lib/validatePassword";
import { CheckCircle2, XCircle } from "lucide-react";

export const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prt = searchParams.get("prt");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [form, setForm] = useState({
    password: "",
    confirmPassword: "",
  });

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleResetPassword = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (validatePassword(form.password)) {
      setPasswordError(false);
    } else {
      setPasswordError(true);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match");
      return;
    }

    setIsLoading(true);
    try {
      await SSO.resetPassword({ password: form.password, code: prt || "" });
      alert(
        "Password changed successfully, you will now be redirected to the login page"
      );
      navigate("/login");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!prt) {
    return null;
  }

  return (
    <div className="pt-40 px-4 py-12 bg-white max-w-lg mx-auto flex flex-col gap-4 w-full">
      <form className="flex flex-col gap-4" onSubmit={handleResetPassword}>
        <h1 className="text-h3 sb text-gray-900 mb-4">Reset your password</h1>

        <label className="flex flex-col gap-2">
          <span className="text-small">New Password *</span>
          <Input
            type="password"
            placeholder="Type here"
            name="password"
            value={form.password || ""}
            onChange={handleInputChange}
            required
          />
        </label>
        <div className="flex items-start">
          {passwordError ? (
            <XCircle size={16} className="flex-0 mr-2 text-red-700" />
          ) : (
            <CheckCircle2 size={16} className="mr-2" />
          )}
          <span className={twMerge("text-xs", passwordError && "text-red-700")}>
            Your password should have at least 8 characters, 1 small letter, 1
            capital letter, 1 number and a symbol. Allowed symbols are !, @, #,
            $, %, ^, & and *.
          </span>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-small">Confirm Password *</span>
          <Input
            type="password"
            placeholder="Type here"
            name="confirmPassword"
            value={form.confirmPassword || ""}
            onChange={handleInputChange}
            required
          />
        </label>
        {error && (
          <p className="text-red-700 text-small text-center">{error}</p>
        )}
        <Button type="submit" className="py-2" loading={isLoading}>
          Change Password
        </Button>
      </form>
    </div>
  );
};
