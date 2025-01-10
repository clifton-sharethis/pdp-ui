import Button from "../../components/Button";
import { Input } from "../../components/Input";
import { useState } from "react";
import { SSO } from "../../lib/services/sso";

export const RecoverPassword = () => {
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handleRecoverPassword = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setIsLoading(true);
    try {
      await SSO.forgotPassword({ email });

      alert("Check your email to proceed with your password recovery");
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-40 px-4 py-12 bg-white max-w-lg mx-auto">
      <h1 className="text-h3 sb text-gray-900 mb-8">Recover Password</h1>

      <form
        className="flex flex-col gap-4 w-full"
        onSubmit={handleRecoverPassword}
      >
        <label className="flex flex-col gap-2">
          <span className="text-small">Email</span>
          <Input
            type="email"
            name="email"
            placeholder="Type here"
            value={email || ""}
            onChange={handleInputChange}
            required
          />
        </label>
        {error && (
          <p className="text-red-700 text-small text-center">{error}</p>
        )}
        <p className="text-small">
          By clicking submit you will receive an email with a link to recover
          your password.
        </p>

        <div className="flex justify-end gap-2">
          <Button
            preset="ghost"
            type="button"
            className="py-2"
            onClick={() => history.back()}
          >
            Cancel
          </Button>
          <Button type="submit" className="py-2" loading={isLoading}>
            Submit
          </Button>
        </div>
      </form>
    </div>
  );
};
