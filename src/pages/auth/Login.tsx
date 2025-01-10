import { useState } from "react";
import { useNavigate, Link } from "react-router";

import Button, { getButtonClasses } from "../../components/Button";
import { Input } from "../../components/Input";
import GoogleLoginButton from "../../components/GoogleLoginButton";
import AppleLoginButton from "../../components/AppleLoginButton";
import { useUserStore } from "../../stores/use-user-store";
import { getNextAuthStep, useAuth } from "../../contexts/Auth";

export const Login = () => {
  const navigate = useNavigate();
  const { login, googleLogin, appleLogin } = useAuth();
  const { setUser } = useUserStore();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsLoading(true);
    try {
      const user = await login(form.email, form.password);
      setUser(user);

      const nextStep = await getNextAuthStep(user);
      navigate(nextStep);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-h3 sb text-gray-900 mb-8 text-center">Log In</h1>

      <div className="mb-2 flex gap-4">
        <div className="flex-1">
          <GoogleLoginButton onClick={googleLogin} />
        </div>
        <div className="flex-1">
          <AppleLoginButton onClick={appleLogin} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-[1px] bg-gray-300 w-full grow"></div>
        <p className="text-small text-center my-2 text-neutral-200">or</p>
        <div className="h-[1px] bg-gray-300 w-full grow"></div>
      </div>

      <form
        className="flex flex-col gap-4 w-full"
        onSubmit={handleLogin}
        method="POST"
      >
        <label className="flex flex-col gap-2">
          <span className="text-small">Work Email</span>
          <Input
            type="email"
            name="email"
            placeholder="Type here"
            value={form.email || ""}
            onChange={handleInputChange}
            required
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-small">Password</span>
          <Input
            type="password"
            name="password"
            placeholder="Type here"
            value={form.password || ""}
            onChange={handleInputChange}
            required
          />
        </label>
        <Link
          to="/recover-password"
          className="text-small sb text-royal hover:underline"
        >
          Forgot your password?
        </Link>
        {error && (
          <p className="text-red-700 text-small text-center">{error}</p>
        )}
        <Button type="submit" loading={isLoading}>
          Log In
        </Button>
        <p className="text-small">
          Don&apos;t have an account?{" "}
          <Link className="text-royal hover:underline" to="/register">
            Sign up
          </Link>
        </p>
      </form>
      <hr className="my-6 border-royal" />
      <div className="flex gap-2">
        <Link
          to="/request-free-trial"
          className={getButtonClasses({
            className:
              "bg-white border border-royal text-royal w-full flex-1 hover:bg-royal-300",
          })}
        >
          Request Free Trial
        </Link>
        <Link
          to="/request-enterprise"
          className={getButtonClasses({
            preset: "yellow",
            className: "w-full flex-1",
          })}
        >
          Explore Enterprise Plan
        </Link>
      </div>
    </div>
  );
};
