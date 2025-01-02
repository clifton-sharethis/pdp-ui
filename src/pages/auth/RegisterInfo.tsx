import Button from "../../components/Button";
import { Input } from "../../components/Input";
import SliderCircles from "../../components/SliderCircles";
import { useNavigate } from "react-router";
import { useState } from "react";
import { API } from "../../lib/services/api";
import { useUserStore } from "../../stores/use-user-store";
import { formatPhoneNumber } from "../../lib/formatPhoneNumber";
import { getNextAuthStep } from "../../contexts/Auth";

export const RegisterInfo = () => {
  const navigate = useNavigate();
  const { _id: userId, setUser } = useUserStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
  });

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

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      const response = await API.updateUserById(userId, {
        name: form.name,
      });
      setUser(response);

      const nextStep = await getNextAuthStep(response);
      navigate(nextStep)
    } catch (error: any) {
      if (error.hasOwnProperty("message")) {
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <form className="flex flex-col gap-4 w-full" onSubmit={handleRegister}>
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-h3 sb text-gray-900 ">Account Information</h1>
          <SliderCircles count={3} active={1} />
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-small">Full Name*</span>
          <Input
            type="text"
            placeholder="Type here"
            name="name"
            value={form.name || ""}
            onChange={handleInputChange}
            required
          />
        </label>

        {error && (
          <p className="text-red-700 text-small text-center">{error}</p>
        )}

        <Button loading={isLoading} type="submit" className="py-2">
          Continue
        </Button>
      </form>
    </div>
  );
};
