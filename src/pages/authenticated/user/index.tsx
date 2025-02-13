import Navbar from "@/components/Navbar";

import ChangePasswordForm from "./ChangePasswordForm";
import UserForm from "./UserForm";

export const User = () => {
  return (
    <>
      <Navbar>
        <h2 className="text-h5 sb">User Profile</h2>
      </Navbar>
      <div className="p-4 space-y-4 max-w-2xl">
        <UserForm />
        <ChangePasswordForm />
      </div>
    </>
  );
};
