import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle, Plus, X } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/Button";
import IconButton from "@/components/IconButton";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Select from "@/components/Select";
import { API } from "@/lib/services/api";
import { OrganizationRole, ROLE_OPTIONS } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

export interface Invitation {
  invitedUser: string;
  role: OrganizationRole["role"];
}

const DEFAULT_MEMBER: Invitation = {
  invitedUser: "",
  role: "MEMBER",
};

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface InviteOrganizationMemberModalProps
  extends Omit<ModalProps, "children"> {}

const InviteOrganizationMemberModal: React.FC<
  InviteOrganizationMemberModalProps
> = ({ onOpenChange, ...props }) => {
  const queryClient = useQueryClient();
  const { currentOrganization: organization } = useUserStore();

  const [newMembers, setNewMembers] = useState<Invitation[]>([DEFAULT_MEMBER]);
  const [sending, setSending] = useState(false);

  const handleAddAnotherMember = (
    e: React.MouseEvent | React.KeyboardEvent
  ) => {
    e.preventDefault();
    setNewMembers((members) => [...members, DEFAULT_MEMBER]);
  };

  const handleRemoveMember = (index: number) => {
    setNewMembers((members) => members.filter((_, i) => i !== index));
  };

  const handleMemberEmailChange =
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setNewMembers((members) => {
        const newMembers = [...members];
        newMembers[index] = {
          ...newMembers[index],
          invitedUser: e.target.value,
        };
        return newMembers;
      });
    };

  const handleMemberRoleChange =
    (index: number) =>
    ({ value }: { value: OrganizationRole["role"] }) => {
      setNewMembers((members) => {
        const newMembers = [...members];
        newMembers[index] = { ...newMembers[index], role: value };
        return newMembers;
      });
    };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSending(true);

    const responses = await Promise.all(
      newMembers.map(async ({ role, ...invitation }) => {
        try {
          return await API.inviteOrganizationMember({
            ...invitation,
            invitedUser: invitation.invitedUser.toLowerCase(),
            organization: { ...organization!, role },
          });
        } catch (error) {
          return { ...invitation, error };
        }
      })
    );

    queryClient.invalidateQueries({
      queryKey: ["organizations", "current", "pending"],
    });

    setSending(false);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const errors = responses.filter((response: any) => response.error);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const successes = responses.filter((response: any) => !response.error);

    if (successes.length > 0) {
      const successesEmails = successes.map(
        (invitation) => invitation.invitedUser
      );
      toast.success(
        <div className="flex flex-row">
          <CheckCircle size={20} className="text-royal-light mr-2" />
          <div>
            <div className="font-semibold">
              Successfully sent invitation to:
            </div>
            <ul className="list-disc ml-4">
              {successesEmails.map((email, index) => (
                <li key={index}>{email}</li>
              ))}
            </ul>
          </div>
        </div>
      );

      setNewMembers((newMembers) =>
        newMembers.filter(
          (member) => !successesEmails.includes(member.invitedUser)
        )
      );
    }
    if (errors.length === 0) {
      //clear form
      onOpenChange?.(false);
      setNewMembers([DEFAULT_MEMBER]);
    } else {
      toast.error(
        <div className="flex flex-row">
          <AlertCircle size={20} className="text-red-500 mr-2" />
          <div>
            <div className="font-semibold">Failed to send invitations to:</div>
            <ul className="list-disc ml-4">
              {errors.map((error, index) => (
                <li key={index}>{error.invitedUser}</li>
              ))}
            </ul>
          </div>
        </div>
      );
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title="Invite New Members"
      description="Invite new members by email to join your organization"
      onOpenChange={(newOpenValue) => {
        onOpenChange?.(newOpenValue);
      }}
      {...props}
    >
      <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
        <table className="border-separate border-spacing-2 w-full text-left">
          <thead>
            <tr>
              <th className="font-semibold">Email</th>
              <th className="font-semibold w-20">Role</th>
            </tr>
          </thead>
          <tbody>
            {newMembers.map((member, index) => (
              <tr key={index}>
                <td>
                  <Input
                    className="flex-1"
                    type="email"
                    placeholder="john@doe.com"
                    required
                    value={member.invitedUser}
                    onChange={handleMemberEmailChange(index)}
                    requestFocusOnRender={newMembers.length - 1 === index}
                    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                      if (e.key === "Enter") {
                        handleAddAnotherMember(e);
                      }
                    }}
                  />
                </td>

                <td className="w-20">
                  <Select
                    className="border border-neutral-200 !rounded-md"
                    value={ROLE_OPTIONS.find(
                      (option) => option.value === member.role
                    )}
                    onChange={handleMemberRoleChange(index)}
                    options={ROLE_OPTIONS}
                  ></Select>
                </td>

                <td className="w-8">
                  <IconButton
                    onClick={() => handleRemoveMember(index)}
                    tooltip="Remove member invite"
                    disabled={index === 0}
                  >
                    <X />
                  </IconButton>
                </td>
              </tr>
            ))}
            {!newMembers.length && (
              <tr>
                <td className="text-neutral-200" colSpan={2}>
                  No members added
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Button
          className="self-start text-royal flex flex-row gap-1"
          preset="ghost"
          onClick={handleAddAnotherMember}
        >
          <Plus size={20} /> Add another
        </Button>
        <Button className="self-end" preset="green" disabled={sending}>
          {sending ? "Sending..." : "Send Invitation"}
        </Button>
      </form>
    </Modal>
  );
};

export default InviteOrganizationMemberModal;
