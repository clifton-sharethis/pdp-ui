import { API } from "../../lib/services/api";
import { OrganizationInvitation } from "../../models/Organization";
import Button from "../../components/Button";
import { useEffect, useState } from "react";
import Checkbox from "../../components/Checkbox";
import { twMerge } from "tailwind-merge";
import { Loader2 } from "lucide-react";
import { useUserStore } from "../../stores/use-user-store";
import { useNavigate } from "react-router";
import { getUserToken } from "../../lib/services/request";
import { getNextAuthStep } from "../../contexts/Auth";

export const Invitations = () => {
  const navigate = useNavigate();
  const { setUser, ...user } = useUserStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function getData() {
      setLoading(true);
      try {
        const response = await API.getPendingInvitations();
        setInvitations(response);
      } catch (error: unknown) {
        if (error instanceof Error) {
          setError(error.message);
        }
      } finally {
        setLoading(false);
      }
    }

    getData();
  }, []);

  useEffect(() => {
    if (invitations.length > 0) {
      setSelected(invitations.map((i) => i._id));
    }
  }, [invitations]);

  const handleSelectInvitation = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((i) => i !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  const handleDeclineAll = async () => {
    setLoading(true);

    try {
      await Promise.all(
        invitations.map((invitation) => API.rejectInvitation(invitation._id))
      );

      const nextStep = await getNextAuthStep(user);
      navigate(nextStep);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    setLoading(true);
    try {
      const acceptPromises = invitations
        .filter((invitation) => selected.includes(invitation._id))
        .map((invitation) => API.acceptInvitation(invitation._id));
      await Promise.all([...acceptPromises]);

      const newUser = await API.getSelf();
      setUser(newUser);

      await getUserToken();

      navigate("/conversations");
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const getIsSelected = (id: string) => selected.includes(id);

  if (loading) {
    return (
      <div className="grid place-items-center py-8">
        <Loader2 className="text-royal animate-spin" size={48} />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto flex flex-col">
      <div className="flex gap-6 items-center">
        <div className="relative bg-neutral-white rounded-full shadow-centered inline-flex items-center justify-center p-4 mx-auto aspect-square shrink-0">
          <img width={80} className="object-cover" src="/mail.svg" alt="Logo" />
          <div className="w-8 h-8 absolute top-0 right-0 p-1 shadow flex items-center justify-center bg-royal rounded-full text-neutral-white text-xl font-bold">
            {invitations?.length || 0}
          </div>
        </div>

        <p className="text-h3 sb">
          You have{" "}
          {invitations.length > 1
            ? `${invitations.length} pending invitations`
            : "an invitation"}
        </p>
      </div>

      <div>
        <div className="space-y-2 mt-12 mb-8">
          {invitations.map((invitation) => (
            <div
              key={invitation._id}
              className={twMerge(
                "p-4 border-2 border-neutral-400 rounded-md flex gap-2 transition-all items-center cursor-pointer",
                getIsSelected(invitation._id) && " border-royal"
              )}
              onClick={() => handleSelectInvitation(invitation._id)}
            >
              <Checkbox
                value={invitation.organization.name}
                name="invitation"
                checked={getIsSelected(invitation._id)}
                onChange={() => handleSelectInvitation(invitation._id)}
              />
              <div className="flex-1 space-y-1">
                <p className="text-h5 sb">{invitation.organization.name}</p>

                <p className="text-small">
                  {invitation.invitingUser} has invited you to join{" "}
                  {invitation.organization.name}.
                </p>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <p className="text-red-700 text-small text-center my-2">{error}</p>
        )}

        <div className="flex gap-2 justify-end">
          {selected.length === 0 ? (
            <Button onClick={handleDeclineAll}>
              Decline {invitations.length === 1 ? "" : "all"}
            </Button>
          ) : (
            <Button disabled={selected.length === 0} onClick={handleContinue}>
              Accept{" "}
              {selected.length === invitations.length
                ? invitations.length === 1
                  ? ""
                  : "all"
                : selected.length > 0
                  ? "selected"
                  : ""}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
