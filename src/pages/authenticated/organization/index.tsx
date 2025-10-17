import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import isEqual from "lodash.isequal";
import { Copy, Download, Loader2, Pencil, Trash } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import Button from "@/components/Button";
import ImageUploadModal from "@/components/ImageUploadModal";
import { Input } from "@/components/Input";
import Navbar from "@/components/Navbar";
import Select from "@/components/Select";
import SelectSwitch, { SelectSwitchOption } from "@/components/SelectSwitch";
import SimpleTable, { Column } from "@/components/SimpleTable";
import { SimpleTabs } from "@/components/SimpleTabs";
import SimpleTooltip from "@/components/SimpleTooltip";
import { useConfirmDialog } from "@/contexts/ConfirmDialog";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import downloadCSV from "@/lib/downloadCSV";
import { API } from "@/lib/services/api";
import { getUserToken } from "@/lib/services/request";
import {
  DeliveryCustomField,
  Member,
  Organization,
  PendingInvitation,
  ROLE_ADMIN,
  ROLE_OPTIONS,
} from "@/models/Organization";
import { S3AccessKey } from "@/models/S3AccessKey";
import { User } from "@/models/User";
import { useUserStore } from "@/stores/use-user-store";

import InviteOrganizationMemberModal from "./InviteOrganizationMemberModal";
import {
  ACTIVE_KEYS,
  ARCHIVED_KEYS,
  TabItem as KeysTabItem,
  TABS as KeysTABS,
} from "./OrganizationKeysTypeTabs.config";
import {
  ACTIVE_MEMBERS,
  PENDING_INVITATION,
  TabItem,
  TABS,
} from "./OrganizationMembersStatusTabs.config";
import OrganizationNameEditor from "./OrganizationNameEditor";

const downloadS3KeysAsCSV = (row: S3AccessKey) => {
  const headers = ["publicAccessKey", "secretAccessKey"];
  const data = [
    [row.publicAccessKey, row.secretAccessKey], // Each entry is a row in the CSV
  ];
  downloadCSV(headers, data, "s3-keys");
};

type EditableDeliveryCustomField = DeliveryCustomField & {
  new?: boolean; // optional, only when needed
};

const emptyDeliveryCustomField: EditableDeliveryCustomField = {
  label: "",
  defaultValue: "",
  createdAt: "",
  createdBy: "",
  updatedAt: "",
  updatedBy: "",
  new: true,
};

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text).then(
    () => toast.success("Successfully copied the value."), // Simple success message
    () => toast.error("Error while copying the value.") // Handle any errors
  );
};

export function OrganizationsPage() {
  const queryClient = useQueryClient();
  const confirm = useConfirmDialog();
  const {
    _id: userId,
    setUser,
    currentOrganization: userCurrentOrg,
    email,
  } = useUserStore();
  const [inviteMemberModalOpen, setInviteMemberModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabItem>(ACTIVE_MEMBERS);
  const [activeKeysTab, setActiveKeysTab] = useState<KeysTabItem>(ACTIVE_KEYS);
  const [isUploadImageOpen, setIsUploadImageOpen] = useState(false);
  const [isNewS3AccessKeyGenerated, setIsNewS3AccessKeyGenerated] =
    useState(false);
  const [orgDeliveryCustomFields, setOrgDeliveryCustomFields] = useState<
    DeliveryCustomField[]
  >([]);

  const [orgOriginalDeliveryCustomFields, setOrgOriginalDeliveryCustomFields] =
    useState<DeliveryCustomField[]>([]);

  const organizations = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => API.getOrganizations(),
    select: (data) => data.items || [],
  });

  const { data } = useCurrentOrganization();
  const featureFlags = useOrganizationFeatureFlags();
  const currentOrganization = data?.organization;
  const currentLogo = data?.logo;

  const members = useQuery({
    queryKey: ["organizations", "current", "members", currentOrganization?._id],
    queryFn: () => API.getOrganizationMembers(),
    enabled: !!currentOrganization?._id,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (currentOrganization?.audienceDeliveryFields) {
      setOrgDeliveryCustomFields(currentOrganization.audienceDeliveryFields);
      setOrgOriginalDeliveryCustomFields(
        currentOrganization.audienceDeliveryFields
      );
    }
  }, [currentOrganization?.audienceDeliveryFields]);

  const activeS3Keys = useQuery({
    queryKey: ["organizations", "active", "s3keys", currentOrganization?._id],
    // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
    queryFn: () => API.getOrganizationS3Keys(currentOrganization?._id!),
    enabled: !!currentOrganization?._id,
    placeholderData: keepPreviousData,
    select: (data) =>
      data
        .filter((item) => !item.deleted)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
  });

  const archivedS3Keys = useQuery({
    queryKey: ["organizations", "archived", "s3keys", currentOrganization?._id],
    // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
    queryFn: () => API.getOrganizationS3Keys(currentOrganization?._id!),
    enabled: !!currentOrganization?._id,
    placeholderData: keepPreviousData,
    select: (data) =>
      data
        .filter((item) => item.deleted)
        .sort(
          (a, b) =>
            new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
        ),
  });

  const pendingMembers = useQuery({
    queryKey: ["organizations", "current", "pending", currentOrganization?._id],
    queryFn: () =>
      // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
      API.getOrganizationInvitationsPending(currentOrganization?._id!),
    enabled: !!currentOrganization?._id && userCurrentOrg?.role === ROLE_ADMIN,
  });

  const updateUser = useMutation({
    mutationKey: ["user", userId],
    mutationFn: async (changes: Partial<User>) => {
      const updatedUser = await API.updateUserById(userId, changes);
      await getUserToken();
      return updatedUser;
    },
    onSuccess: async (data) => {
      // After successful update, refetch critical queries
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["organizations"] }),
        queryClient.invalidateQueries({ queryKey: ["user"] }),
        queryClient.invalidateQueries({ queryKey: ["recentConversations"] }),
      ]);

      setUser(data);
      setActiveTab(ACTIVE_MEMBERS);

      const newOrgId = data.currentOrganization?._id;
      const newOrgName = organizations.data?.find(
        (org) => org._id === newOrgId
      )?.name; // organizations endpoint is the source of truth regarding name

      toast.success(`Current organization switched to`, {
        description: newOrgName || newOrgId,
      });
    },
    onError: () => {
      toast.error("Failed to switch organization");
    },
  });

  const updateOrg = useMutation({
    mutationKey: ["organization", currentOrganization?._id],
    mutationFn: (changes: Partial<Organization>) =>
      API.updateOrganization(currentOrganization!._id, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations"],
      });
      queryClient.invalidateQueries({
        queryKey: ["user"],
      });
      toast.success("Organization updated successfully.");
    },
    onError: () => {
      toast.error("Failed to update organization, please try again.");
    },
  });

  const updateOrgImage = useMutation({
    mutationKey: ["organization", currentOrganization?._id, "image"],
    mutationFn: API.uploadOrgLogo,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations"],
      });
      toast.success("Organization updated successfully.");
    },
    onError: () => {
      toast.error("Failed to update organization, please try again.");
    },
  });

  const removeMember = useMutation({
    mutationKey: ["organization", "remove-member", currentOrganization?._id],
    mutationFn: (userId: string) =>
      API.removeOrganizationMember(userId, currentOrganization!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations", "current"],
      });
      toast.success("Member deleted successfully.");
    },
    onError: () => {
      toast.error("Failed to delete member, please try again.");
    },
  });

  const updateDeliveryCustomFields = async () => {
    try {
      const firstMissingLabel = orgDeliveryCustomFields.find(
        (field) => !field.label?.trim()
      );

      if (firstMissingLabel) {
        toast.error("All custom fields must have a label.");
        return;
      }
      await API.updateOrgDeliveryCustomFields({
        orgId: currentOrganization!._id,
        deliveryCustomFields: orgDeliveryCustomFields,
      });
      // If you want to target only the active org
      queryClient.invalidateQueries({
        queryKey: [
          "organizations",
          "current",
          userId,
          currentOrganization?._id,
        ], // make sure it's aligned with your hook's key
      });
      toast.success("Delivery custom fields updated successfully.");
    } catch (error) {
      console.error("Error updating delivery custom fields:", error);
      toast.error(
        "Failed to update delivery custom fields, please try again. " +
          (error instanceof Error ? error.message : "")
      );
    }
  };

  const addNewDeliveryCustomField = () => {
    if (orgDeliveryCustomFields.length >= 10) {
      toast.warning("Organizations can only have up to 10 custom fields.");
      return;
    }
    setOrgDeliveryCustomFields((prev) => [
      ...prev,
      { ...emptyDeliveryCustomField },
    ]);
  };

  const archiveS3AccessKey = useMutation({
    mutationKey: [
      "organizations",
      "archive-key",
      "s3keys",
      currentOrganization?._id,
    ],
    mutationFn: (accessKey: string) =>
      // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
      API.archiveS3AccessKey(accessKey, currentOrganization?._id!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [
          "organizations",
          "active",
          "s3keys",
          currentOrganization?._id,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "organizations",
          "archived",
          "s3keys",
          currentOrganization?._id,
        ],
      });
      toast.success("S3 Access Key archived successfully.");
    },
    onError: () => {
      toast.error("Failed to archive S3 Access key, please try again.");
    },
  });

  const generateS3AccessKey = useMutation({
    mutationKey: [
      "organizations",
      "generate-key",
      "s3keys",
      currentOrganization?._id,
    ],
    mutationFn: () =>
      // eslint-disable-next-line @typescript-eslint/no-non-null-asserted-optional-chain
      API.generateS3AccessKey(currentOrganization?._id!),
    onSuccess: (data) => {
      setIsNewS3AccessKeyGenerated(true);
      const activeS3AccessKeyList =
        queryClient.getQueryData<S3AccessKey[]>([
          "organizations",
          "active",
          "s3keys",
          currentOrganization?._id,
        ]) || [];
      activeS3AccessKeyList.push(data);
      queryClient.setQueryData(
        ["organizations", "active", "s3keys", currentOrganization?._id],
        activeS3AccessKeyList
      );
      toast.success("Generated S3 Access Key archived successfully.");
    },
    onError: () => {
      toast.error("Failed to Generated S3 Access key, please try again.");
    },
  });

  const removeInvitation = useMutation({
    mutationKey: [
      "organization",
      "remove-invitation",
      currentOrganization?._id,
    ],
    mutationFn: API.deleteOrganizationMemberInvitation,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations", "current", "pending"],
      });
      toast.success("Invitation was removed successfully");
    },
    onError: () => {
      toast.error("Failed to update organization member");
    },
  });

  const updateRole = useMutation({
    mutationKey: ["organization", "update-member"],
    mutationFn: API.updateOrganizationMemberRole,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["organizations", "current", "members"],
      });
      toast.success("Member role updated successfully.");
    },
    onError: () => {
      toast.error("Failed to update member role. Please contact support.");
    },
  });

  const handleMemberAction = (actionId: string, member: Member) => {
    if (actionId === "delete-org-member") {
      confirm({
        title: "Delete member",
        description: `Are you sure you want to delete this member of the organization?`,
        onConfirm: async () => {
          await removeMember.mutateAsync(member._id);
        },
      });
    }
  };

  const handleActiveS3AccessKeysActions = (
    actionId: string,
    accessKey: S3AccessKey
  ) => {
    if (actionId === "archive-s3-access-key") {
      confirm({
        title: "Confirm Archive Action",
        description: `You are about to archive the Access Key "${accessKey.publicAccessKey}".
                      This key will no longer be active.
                      Are you sure you want to proceed?`,
        onConfirm: async () => {
          await archiveS3AccessKey.mutateAsync(accessKey.publicAccessKey);
        },
      });
    }
  };

  const handleDeliveryCustomFieldActions = (
    actionId: string,
    deliveryCustomField: DeliveryCustomField
  ) => {
    if (actionId === "delete-delivery-custom-field") {
      if (!deliveryCustomField?.label) {
        setOrgDeliveryCustomFields((prev) =>
          prev.filter(
            (_, i) => i !== orgDeliveryCustomFields.indexOf(deliveryCustomField)
          )
        );
        return;
      }
      confirm({
        title: "Confirm Delete Action",
        description: `You are about to delete the field ${deliveryCustomField?.label},
                      Are you sure you want to proceed?`,
        onConfirm: () => {
          setOrgDeliveryCustomFields((prev) =>
            prev.filter(
              (_, i) =>
                i !== orgDeliveryCustomFields.indexOf(deliveryCustomField)
            )
          );
        },
      });
    }
  };

  const handleGenerateS3AccessKey = async () => {
    await generateS3AccessKey.mutateAsync();
  };

  const handlePendingInvitationAction = (
    _: string,
    { _id }: { _id: string }
  ) => {
    confirm({
      title: "Delete pending invitation",
      description: `Are you sure you want to delete this invitation?`,
      onConfirm: async () => {
        return await removeInvitation.mutateAsync(_id);
      },
    });
  };

  const handleOrganizationSwitch = async ({ value }: SelectSwitchOption) => {
    const newOrg = organizations.data!.find((org) => org._id === value);

    if (!newOrg) {
      toast.error(
        "There was an issue trying to switch organization. Please contact support."
      );
      return;
    }

    // First invalidate all queries to ensure fresh data
    queryClient.invalidateQueries();

    // Then update the user with new organization
    updateUser.mutate({
      currentOrganization: newOrg as unknown as User["currentOrganization"],
    });
  };

  const handleOrganizationRename = async (name: string) => {
    updateOrg.mutate({
      name,
    });
  };

  const handleInviteMemberModalOpen = () => {
    setInviteMemberModalOpen(true);
  };

  const handleMemberChange = (newMember: Member) => {
    updateRole.mutate({
      userId: newMember._id,
      role: newMember.role,
    });
  };

  const handleEditImage = () => {
    setIsUploadImageOpen(true);
  };

  const handleUpdateImage = async (file: File): Promise<void> => {
    await updateOrgImage.mutateAsync(file);
  };

  if (!currentOrganization || !organizations.data) {
    return null;
  }

  const isAdmin = userCurrentOrg?.role === ROLE_ADMIN;

  const organizationOptions = organizations.data.map(({ _id, name }) => ({
    value: _id,
    label: name,
  }));

  const s3ActiveKeysColumns = [
    {
      label: "Access Key",
      key: "publicAccessKey",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Created By",
      key: "createdBy.email",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Created At",
      key: "createdAt",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) => dayjs(`${value}`).format("YYYY-MM-DD"),
    },
  ];

  if (isNewS3AccessKeyGenerated) {
    const secretKeyColumn = {
      label: "Secrets Access Key",
      key: "secretAccessKey",
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (_value: string, _formatted: string, row: S3AccessKey) => {
        return (
          <div className="w-full flex items-center gap-[20px]">
            <div className="flex w-full text-royal font-bold">
              {row.secretAccessKey}
            </div>
            <div className="flex w-full gap-[5px]">
              <SimpleTooltip value="Download as CSV">
                <Download
                  className="cursor-pointer"
                  onClick={() => {
                    downloadS3KeysAsCSV(row);
                  }}
                />{" "}
              </SimpleTooltip>
              <SimpleTooltip value="Copy">
                <Copy
                  className="cursor-pointer"
                  onClick={() => {
                    copyToClipboard(row.secretAccessKey);
                  }}
                />{" "}
              </SimpleTooltip>
            </div>
          </div>
        );
      },
    };
    s3ActiveKeysColumns.splice(1, 0, secretKeyColumn);
  }

  const s3ActiveKeysActions = isAdmin
    ? [
        {
          id: "archive-s3-access-key",
          icon: <Trash />,
          tooltip: "Archive access key",
        },
      ]
    : undefined;

  const s3ArchivedKeysColumns = [
    {
      label: "Access Key",
      key: "publicAccessKey",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Created By",
      key: "createdBy.email",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Created At",
      key: "createdAt",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) => dayjs(`${value}`).format("YYYY-MM-DD"),
    },
    {
      label: "Archived By",
      key: "deletedBy.email",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Archived At",
      key: "deletedAt",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) => dayjs(`${value}`).format("YYYY-MM-DD"),
    },
  ];

  const memberColumns = [
    {
      label: "Team member",
      key: "name",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Email",
      key: "email",
    },
    {
      label: "Role",
      key: "role",
      render: (value: string, _formatted: string, row: Member) => {
        const memberRoleOption = ROLE_OPTIONS.find(
          (option) => option.value === value
        );

        if (userCurrentOrg?.role === ROLE_ADMIN) {
          return (
            <div className="w-32">
              <Select
                className="border border-neutral-200 !rounded-md"
                value={memberRoleOption}
                onChange={({ value }: { value: string }) =>
                  handleMemberChange({ ...row, role: value })
                }
                options={ROLE_OPTIONS}
              />
            </div>
          );
        } else {
          return <div>{memberRoleOption?.label || value}</div>;
        }
      },
    },
  ];

  const memberActions = isAdmin
    ? [
        {
          id: "delete-org-member",
          icon: <Trash />,
          tooltip: "Delete organization member",
          hidden: (member: Member) => member._id === userId,
        },
      ]
    : undefined;

  const pendingInvitationsColumns: Column<PendingInvitation>[] = [
    {
      label: "Email",
      key: "invitedUser",
      headClassName: "w-full",
      cellClassName: "w-full",
    },
    {
      label: "Role",
      key: "organization",
      format: (value) =>
        ROLE_OPTIONS.find((option) => {
          if (typeof value === "object" && "role" in value) {
            return option.value === value.role;
          }
          return false;
        })?.label || `${value}`,
    },
    {
      label: "Invited By",
      key: "invitingUser",
    },
    {
      label: "Invitation Date",
      key: "createdAt",
      format: (value: unknown) =>
        dayjs(`${value}`).format("DD, MMM YYYY HH:mm"),
    },
  ];

  const pendingInvitationsActions = [
    {
      id: "delete-pending-invitation",
      icon: <Trash />,
      tooltip: "Delete invitation",
    },
  ];

  const deliveryCustomFields = [
    {
      label: "Field Name",
      key: "label",
      headClassName: "w-full",
      cellClassName: "w-full",
      render: (
        value: string,
        _formatted: string,
        row: EditableDeliveryCustomField
      ) => {
        if (row.new) {
          return (
            <div>
              <Input
                placeholder="Type here"
                value={value}
                onChange={(e) => {
                  const newValue = e.target.value;
                  const newRow = { ...row, label: newValue };
                  const updatedFields = orgDeliveryCustomFields.map(
                    (field, i) =>
                      i === orgDeliveryCustomFields.indexOf(row)
                        ? newRow
                        : field
                  );
                  setOrgDeliveryCustomFields(updatedFields);
                }}
              />
            </div>
          );
        } else {
          return <div>{value}</div>;
        }
      },
    },
    {
      label: "Default Value",
      key: "defaultValue",
      render: (value: string, _formatted: string, row: DeliveryCustomField) => {
        return (
          <div>
            <Input
              placeholder="Type here"
              value={value}
              onChange={(e) => {
                const newValue = e.target.value;
                const newRow = { ...row, defaultValue: newValue };
                const updatedFields = orgDeliveryCustomFields.map((field, i) =>
                  i === orgDeliveryCustomFields.indexOf(row) ? newRow : field
                );
                setOrgDeliveryCustomFields(updatedFields);
              }}
            />
          </div>
        );
      },
    },
    {
      label: "Created By",
      key: "createdBy",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) => (value ? String(value) : String(email)),
    },
    {
      label: "Updated At",
      key: "updatedAt",
      headClassName: "w-full",
      cellClassName: "w-full",
      format: (value: unknown) =>
        dayjs(`${value ? value : new Date()}`).format("YYYY-MM-DD"),
    },
  ];

  return (
    <>
      <Navbar>
        <h2 className="text-h5 sb">My Organization</h2>
      </Navbar>

      <div className="px-7 py-8 space-y-4">
        {/* Organization profile */}
        <div className="px-20 py-12 bg-royal rounded-lg flex flex-row items-center overflow-hidden max-md:flex-col max-md:gap-16">
          <div className="flex-1 flex flex-row items-center gap-8">
            <div className="rounded-full overflow-hidden w-[100px] h-[100px] grid place-items-center relative bg-white">
              {isAdmin && (
                <div
                  onClick={handleEditImage}
                  className="cursor-pointer text-white absolute top-0 left-0 w-full h-full bg-black/20 z-10 opacity-0 hover:opacity-100 grid place-items-center"
                >
                  <Pencil size={32} />
                </div>
              )}
              <img
                src={currentLogo || ""}
                alt=""
                className="object-contain object-center"
              />
            </div>
            <div>
              {isAdmin ? (
                <OrganizationNameEditor
                  value={currentOrganization.name}
                  onChange={handleOrganizationRename}
                />
              ) : (
                <div className="h-[32px] !text-lg font-semibold text-neutral-white">
                  {currentOrganization.name}
                </div>
              )}
              <div className="flex items-center justify-center gap-1 text-neutral-500 text-sm font-thin">
                <Copy
                 className="cursor-pointer"
                  onClick={() => {
                    copyToClipboard(currentOrganization?._id);
                  }}
                  size={20}
                />
                <span>Organization Id:</span>
                <span>
                  {currentOrganization?._id?.replace(/./g, "X").slice(0, 10)}
                </span>
              </div>
            </div>
          </div>

          <div className="relative">
            {organizations.data.length > 1 && (
              <SelectSwitch
                className="bg-mint rounded-full w-[200px] flex flex-row items-center justify-start"
                options={organizationOptions}
                value={organizationOptions.find(
                  (option) => option.value === currentOrganization?._id
                )}
                onChange={handleOrganizationSwitch}
                disabled={
                  organizationOptions.length <= 1 &&
                  currentOrganization?._id === organizationOptions[0].value
                }
              >
                {updateUser.isPending ? (
                  <div className="relative">
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                      <Loader2 className="animate-spin text-white" />
                    </span>
                    <span className="opacity-0">Switch organization</span>
                  </div>
                ) : (
                  "Switch organization"
                )}
              </SelectSwitch>
            )}
          </div>
        </div>

        {featureFlags.data_onboarding === true && (
          <div className="border border-neutral-400 rounded-lg p-6 space-y-4">
            <div className="flex flex-row gap-8 items-center">
              <h2 className="text-h5 sb">Key Management (2 keys allowed)</h2>
              <div className="flex-1" />
              <div className="flex flex-row items-center gap-2">
                {isAdmin && (
                  <Button
                    preset="royal"
                    onClick={handleGenerateS3AccessKey}
                    disabled={(activeS3Keys?.data ?? []).length >= 2}
                  >
                    Generate New Key
                  </Button>
                )}
              </div>
            </div>

            <SimpleTabs<KeysTabItem>
              options={[...KeysTABS]}
              active={activeKeysTab}
              onClick={setActiveKeysTab}
            />

            {/* ACTIVE S3 ACCESS KEYS */}
            <div className="w-full overflow-auto">
              {activeKeysTab === ACTIVE_KEYS && (
                <SimpleTable
                  columns={s3ActiveKeysColumns}
                  data={activeS3Keys.data || []}
                  actions={s3ActiveKeysActions}
                  loading={activeS3Keys.isPending}
                  error={
                    activeS3Keys.isError
                      ? "There was an error while fetching s3 keys."
                      : undefined
                  }
                  emptyMessage="No Keys"
                  onActionTrigger={handleActiveS3AccessKeysActions}
                />
              )}

              {/* ARCHIVED S3 ACCESS KEYS */}
              {activeKeysTab === ARCHIVED_KEYS && (
                <SimpleTable
                  columns={s3ArchivedKeysColumns}
                  data={archivedS3Keys.data || []}
                  loading={archivedS3Keys.isPending}
                  error={
                    archivedS3Keys.isError
                      ? "There was an error while fetching s3 keys."
                      : undefined
                  }
                  emptyMessage="No Keys"
                />
              )}
            </div>
          </div>
        )}
        <div className="border border-neutral-400 rounded-lg p-6 space-y-4">
          <div className="flex flex-row gap-8 items-center">
            <h2 className="text-h5 sb">Delivery Custom Fields</h2>
            <div className="flex-1" />
            <div className="flex flex-row items-center gap-2">
              <Button preset="green" onClick={addNewDeliveryCustomField}>
                Add New Field
              </Button>
              <Button
                disabled={isEqual(
                  orgDeliveryCustomFields,
                  orgOriginalDeliveryCustomFields
                )}
                preset="royal"
                onClick={updateDeliveryCustomFields}
              >
                Save Changes
              </Button>
            </div>
          </div>

          <SimpleTable
            columns={deliveryCustomFields}
            data={orgDeliveryCustomFields || []}
            actions={[
              {
                id: "delete-delivery-custom-field",
                icon: <Trash />,
                tooltip: "Delete delivery custom field",
              },
            ]}
            loading={!orgDeliveryCustomFields}
            error={
              members.isError
                ? "There was an error while fetching the deliveryCustom fields."
                : undefined
            }
            emptyMessage="No delivery custom fields"
            onActionTrigger={handleDeliveryCustomFieldActions}
          />
        </div>
        <div className="border border-neutral-400 rounded-lg p-6 space-y-4">
          <div className="flex flex-row gap-8 items-center">
            <h2 className="text-h5 sb">Members</h2>
            <div className="flex-1" />
            <div className="flex flex-row items-center gap-2">
              {isAdmin && (
                <Button preset="green" onClick={handleInviteMemberModalOpen}>
                  Invite Member
                </Button>
              )}
            </div>
          </div>

          <SimpleTabs<TabItem>
            options={[...TABS]}
            hidden={!isAdmin ? [PENDING_INVITATION] : undefined}
            active={activeTab}
            onClick={setActiveTab}
          />

          {/* ACTIVE MEMBERS */}
          <div className="w-full overflow-auto">
            {activeTab === ACTIVE_MEMBERS && (
              <SimpleTable
                columns={memberColumns}
                data={members.data?.users || []}
                actions={memberActions}
                loading={members.isPending}
                error={
                  members.isError
                    ? "There was an error while fetching the members."
                    : undefined
                }
                emptyMessage="No members"
                onActionTrigger={handleMemberAction}
              />
            )}

            {/* PENDING INVITATIONS */}
            {activeTab === PENDING_INVITATION && (
              <SimpleTable<PendingInvitation>
                columns={pendingInvitationsColumns}
                actions={pendingInvitationsActions}
                data={pendingMembers.data}
                loading={pendingMembers.isPending}
                error={
                  pendingMembers.isError
                    ? "There was an error while fetching the pending invitations."
                    : undefined
                }
                emptyMessage="No pending members"
                onActionTrigger={handlePendingInvitationAction}
              />
            )}
          </div>
        </div>
      </div>
      <InviteOrganizationMemberModal
        open={inviteMemberModalOpen}
        onOpenChange={(newOpenValue) => setInviteMemberModalOpen(newOpenValue)}
      />
      <ImageUploadModal
        open={isUploadImageOpen}
        onOpenChange={setIsUploadImageOpen}
        onSelect={handleUpdateImage}
        isLoading={updateOrgImage.isPending}
      />
    </>
  );
}
