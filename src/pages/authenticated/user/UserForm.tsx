"use client";
import { useEffect, useState } from "react";

import Button from "@/components/Button";
import { Input } from "@/components/Input";
import { formatPhoneNumber } from "@/lib/formatPhoneNumber";
import { API } from "@/lib/services/api";
import { useUserStore } from "@/stores/use-user-store";

const UserForm = () => {
  const { _id: userId, setUser, ...user } = useUserStore();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    company: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    setForm({
      name: user.name,
      phone: user.phone,
      company: user.company,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      const response = await API.updateUserById(userId, {
        phone: form.phone,
        company: form.company,
        name: form.name,
      });
      setUser(response);
      setEditMode(false);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="border border-neutral-400 rounded-md p-6 ">
      <h2 className="text-h4 sb mb-4">My Profile</h2>
      {editMode ? (
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {user.email && (
            <label className="flex flex-col gap-2">
              <span className="text-small">Email</span>
              <Input
                type="email"
                name="name"
                defaultValue={user.email || ""}
                disabled
              />
            </label>
          )}
          <label className="flex flex-col gap-2">
            <span className="text-small">Name</span>
            <Input
              type="text"
              placeholder="Type here"
              name="name"
              value={form.name || ""}
              onChange={handleInputChange}
              required
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-small">Phone Number</span>
            <Input
              type="tel"
              placeholder="Type here"
              name="phone"
              value={form.phone || ""}
              onChange={handleInputChange}
              required
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-small">Company Name</span>
            <Input
              type="text"
              placeholder="Type here"
              name="company"
              value={form.company || ""}
              onChange={handleInputChange}
              required
            />
          </label>
          {error && (
            <p className="text-red-700 text-small text-center">{error}</p>
          )}
          <div className="py-2 self-end flex gap-2 items-center">
            <Button
              type="button"
              preset="ghost"
              onClick={() => setEditMode(false)}
            >
              Cancel
            </Button>
            <Button
              loading={isLoading}
              type="submit"
              className=""
              disabled={
                !(
                  user.name !== form.name ||
                  user.phone !== form.phone ||
                  user.company !== form.company
                )
              }
            >
              Save Changes
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-2 justify-start">
          <h3 className="text-h5 sb">{user.name}</h3>
          <h3 className="text-p sb text-neutral-200">{user.company}</h3>
          <h3 className="text-p sb text-neutral-200">{user.phone}</h3>
          <h3 className="text-small text-neutral-200">{user.email}</h3>
          <Button onClick={() => setEditMode(true)} className="self-end">
            Edit
          </Button>
        </div>
      )}
    </div>
  );
};

export default UserForm;
