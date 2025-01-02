import { create } from "@/lib/zustand-wrappers";
import { User } from "@/models/User";
import { persist } from "zustand/middleware";

type UserState = User & {
  setUser: (user: User) => void;
};

const initialState: User = {
  company: "",
  created_at: "",
  created_by: null,
  updated_by: null,
  name: "",
  email: "",
  phone: "",
  updated_at: "",
  _id: "",
  organizations: [],
  currentOrganization: undefined,
};

const useUserStore = create(
  persist<UserState>(
    (set) => ({
      ...initialState,
      setUser: (user) => set(user),
    }),
    { name: "@apa/user" }
  )
);

export default useUserStore;
