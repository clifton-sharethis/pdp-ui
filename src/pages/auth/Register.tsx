import { Link } from "react-router";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";

import Button from "../../components/Button";
import { Input } from "../../components/Input";
import AppleLoginButton from "../../components/AppleLoginButton";
import GoogleLoginButton from "../../components/GoogleLoginButton";
import { useState } from "react";
import SliderCircles from "../../components/SliderCircles";
import { useAuth } from "../../contexts/Auth";
import { useUserStore } from "../../stores/use-user-store";
import { validatePassword } from "../../lib/validatePassword";
import { CheckCircle2, XCircle } from "lucide-react";

export const Register = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const { register, googleLogin, appleLogin } = useAuth();
  const { setUser } = useUserStore();
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState(false);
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

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (validatePassword(form.password)) {
      setPasswordError(false);
    } else {
      setPasswordError(true);
      return;
    }

    setIsLoading(true);
    try {
      const user = await register(form.email, form.password);
      setUser(user);

      navigate("/register/info");
    } catch (error: unknown) {
      if (error instanceof Error) {
        if (error.message === "WEAK_PASSWORD") {
          setPasswordError(true);
          return;
        }
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="flex flex-col gap-4 w-full">
        <form className="flex flex-col gap-4" onSubmit={handleRegister}>
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-h3 sb text-gray-900 ">Sign Up</h1>
            <SliderCircles count={3} active={0} />
          </div>

          <label className="flex flex-col gap-2">
            <span className="text-small">Email *</span>
            <Input
              type="email"
              placeholder="Type here"
              name="email"
              value={form.email || ""}
              onChange={handleInputChange}
              required
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-small">Password *</span>
            <Input
              type="password"
              placeholder="Type here"
              name="password"
              value={form.password || ""}
              onChange={handleInputChange}
              required
            />
          </label>
          <div className="flex items-start mb-6">
            {passwordError ? (
              <XCircle size={16} className="flex-0 mr-2 text-red-700" />
            ) : (
              <CheckCircle2 size={16} className="mr-2" />
            )}
            <span
              className={twMerge("text-xs", passwordError && "text-red-700")}
            >
              Your password should have at least 8 characters, 1 small letter, 1
              capital letter, 1 number and a symbol. Allowed symbols are !, @,
              #, $, %, ^, & and *.
            </span>
          </div>
          {error && (
            <p className="text-red-700 text-small text-center">{error}</p>
          )}
          <p className="text-small">
            By clicking create account you agree to our Terms and Conditions and
            confirm you have read our Privacy Policy.
          </p>
          <Button type="submit" className="py-2" loading={isLoading}>
            Create Account
          </Button>
          <p className="text-small">
            Already have an account?{" "}
            <Link className="text-royal hover:underline" to="/">
              Sign in
            </Link>
          </p>
        </form>

        <GoogleLoginButton onClick={googleLogin} />
        <AppleLoginButton onClick={appleLogin} />
      </div>
    </div>
  );
};
