import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { ListFilterPlus } from "lucide-react";
import { FormEventHandler, useState, useEffect, useMemo, useRef } from "react";
import { useOutletContext, useParams } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { Badge } from "@/components/Badge";
import CustomFieldsSearchPopover from "@/components/CustomFieldsSearchPopover";
import ErrorMessage from "@/components/ErrorMessage";
import { Input } from "@/components/Input";
import Select from "@/components/Select";
import Button from "@/components/ui/ShadcnButton";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganization from "@/hooks/useCurrentOrganization";
import useOrganizationDestinations from "@/hooks/useOrganizationDestinations";
import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { uppercaseFirstLetter } from "@/lib/valueFormatters";
import { Audience } from "@/models/Audience";
import { Conversation } from "@/models/Conversation";
import { Destination } from "@/models/Destination";
import { ConversationOutletContext } from "@/pages/authenticated/conversation/layout";
import AudienceDefinition from "@/pages/authenticated/conversation/layout/AudienceDefinition";
import { getConversationQueryKey } from "@/queries/conversation";
import {
  useAudienceDeliveryStore,
  type AudienceDeliveryDraft,
  type AudienceDeliveryForm,
  type AudienceDeliveryDeliveryField,
} from "@/stores/use-audience-delivery-store";

import { TaxonomyAudienceDelivery } from "../taxonomy-audience-delivery";

const CustomAudienceDelivery = () => {
  const queryClient = useQueryClient();
  const params = useParams();
  const conversationId = params.id as string;

  const existingDraft =
    useAudienceDeliveryStore.getState().drafts[conversationId];
  const isDirtyRef = useRef<boolean>(!!existingDraft);
  const setDraft = useAudienceDeliveryStore((s) => s.setDraft);
  const clearDraft = useAudienceDeliveryStore((s) => s.clearDraft);

  const { data: conversation } = useCurrentConversation();
  const { data: currentOrganization } = useCurrentOrganization();
  const { onUpdateAudience } = useOutletContext<ConversationOutletContext>();
  const audience = conversation?.audience;
  const destinations = useOrganizationDestinations();
  const featureFlags = useOrganizationFeatureFlags();

  const { mutateAsync } = useMutation({
    mutationFn: (newConversation: Conversation) =>
      API.updateConversation(conversationId, newConversation),
    mutationKey: ["conversation", conversationId],
    onError: (error) => {
      toast.error(error.message);
    },
    onSuccess: () => {
      toast.success("Your audience change has been submitted successfully");
      queryClient.invalidateQueries({
        queryKey: getConversationQueryKey(conversationId),
      });
    },
  });

  const { data: lookalikeModelDeliveries = [] } = useQuery({
    queryKey: ["lookalike-model-deliveries", conversationId],
    queryFn: async () => {
      const response = await API.getLookalikeModelDeliveriesForConversation({
        conversation_id: conversationId,
      });

      return response?.items || [];
    },
    enabled: !!conversationId,
  });

  const [selectedLookalikeModelKey, setSelectedLookalikeModelKey] = useState<
    string | undefined
  >(audience?.models?.[0]?.key);

  useEffect(() => {
    if (!audience?.models?.length) {
      setSelectedLookalikeModelKey(undefined);
      return;
    }

    const selectedModelStillExists = audience.models.some(
      (model) => model.key === selectedLookalikeModelKey
    );

    if (!selectedModelStillExists) {
      setSelectedLookalikeModelKey(audience.models[0].key);
    }
  }, [audience?.models, selectedLookalikeModelKey]);

  const { mutateAsync: submitLookalikeModelDelivery } = useMutation({
    mutationFn: async ({
      modelKey,
      percentile,
    }: {
      modelKey: string;
      percentile: number;
    }) => {
      return API.submitLookalikeModelDelivery({
        model_key: modelKey,
        conversation_id: conversationId,
        percentile,
      });
    },
    mutationKey: ["lookalike-model-delivery", conversationId],
    onError: (error: Error) => {
      toast.error(error.message || "Failed to submit lookalike model delivery");
    },
    onSuccess: async () => {
      toast.success("Lookalike model delivery submitted successfully");
      await queryClient.invalidateQueries({
        queryKey: ["lookalike-model-deliveries", conversationId],
      });
    },
  });

  const [isArchiveLoading, setIsArchiveLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLookalikeModelSubmitting, setIsLookalikeModelSubmitting] =
    useState(false);

  const [form, setForm] = useState<AudienceDeliveryForm>(
    existingDraft?.form ?? { name: "", tags: [], destinations: [] }
  );

  // tags options state
  const [tagOptions, setTagOptions] = useState<
    { label: string; value: string }[]
  >([]);
  const [isTagsLoading, setIsTagsLoading] = useState(false);

  // fields depending on selected destination
  const [fields, setFields] = useState<Record<string, string>>(
    existingDraft?.fields ?? {}
  );

  const [deliveryCustomFields, setOrgDeliveryCustomFields] = useState<
    Record<string, AudienceDeliveryDeliveryField>
  >(existingDraft?.deliveryCustomFields ?? {});

  const [errors, setErrors] = useState<Record<string, string | null>>({
    name: null,
    tags: null,
    destinations: null,
  });

  const hasLookalikeModel = useMemo(() => {
    return (
      Array.isArray(audience?.models) && (audience?.models?.length || 0) > 0
    );
  }, [audience?.models]);

  const destinationFields = useMemo(
    () =>
      form.destinations
        .map((destination) => {
          return (
            destinations.find((d) => d._id === destination._id)
              ?.apaInputFields || []
          );
        })
        .flat(),
    [destinations, form.destinations]
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    isDirtyRef.current = true;
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleFieldChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    isDirtyRef.current = true;
    setFields((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleDeliveryCustomFieldFieldChange = (
    name: string,
    value: string
  ) => {
    isDirtyRef.current = true;
    setOrgDeliveryCustomFields((prev) => ({
      ...prev,
      [name]: {
        ...prev[name], // keep the existing label
        value: value, // update only the value
      },
    }));
  };

  const handleSelectChange = (name: string) => (newValue: string[]) => {
    isDirtyRef.current = true;
    setForm((prev) => ({
      ...prev,
      [name]: newValue,
    }));
  };

  const handleLookalikeModelDeliverySubmit = async (modelKey?: string) => {
    if (!modelKey) {
      toast.error("Please select a model");
      return;
    }

    const selectedModel = audience?.models?.find(
      (model) => model.key === modelKey
    );

    const percentile = selectedModel?.percentile;

    if (!selectedModel || percentile === undefined) {
      toast.error("Model percentile is missing");
      return;
    }

    setIsLookalikeModelSubmitting(true);
    try {
      await submitLookalikeModelDelivery({
        modelKey,
        percentile,
      });
    } finally {
      setIsLookalikeModelSubmitting(false);
    }
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    if (!conversation) return;

    const validationErrors = { ...errors };

    if (!form.name) {
      validationErrors.name = "This field is required";
    } else {
      validationErrors.name = null;
    }

    if (!form.tags || form.tags.length === 0) {
      validationErrors.tags = "This field is required";
    } else {
      validationErrors.tags = null;
    }

    if (!form.destinations || form.destinations.length === 0) {
      validationErrors.destinations = "This field is required";
    } else {
      validationErrors.destinations = null;
    }

    if (destinationFields.length > 0) {
      destinationFields.forEach((field) => {
        if (!fields[field.field]) {
          validationErrors[field.field] = "This field is required";
        } else {
          validationErrors[field.field] = null;
        }
      });
    }

    if (
      Object.values(validationErrors).some((error) => typeof error === "string")
    ) {
      setErrors(validationErrors);
      return;
    }

    const normalizedDestinations = form.destinations.map((destination) => {
      return {
        name: destination.name,
        slug: destination.slug,
        _id: destination._id,
      };
    });

    const normalizedTags = form.tags.map((tag) => tag.value.toLowerCase());

    const newAudience = {
      ...conversation!.audience,
      tags: normalizedTags,
      destinations: normalizedDestinations,
      name: form.name,
      ...fields,
      ...(Object.keys(deliveryCustomFields)?.length > 0 && {
        audience_delivery_fields: Object.fromEntries(
          Object.entries(deliveryCustomFields).map(([key, field]) => [
            key,
            field.value,
          ])
        ),
      }),
    };

    if (
      !newAudience.status ||
      newAudience.status === "draft" ||
      newAudience.status === "archived" ||
      newAudience.status === "submitted"
    ) {
      newAudience.status = "approved";
    }

    const newConversation = { ...conversation };
    newConversation.audience = newAudience;

    setIsSubmitting(true);
    try {
      await mutateAsync(newConversation);
      clearDraft(conversationId);
      isDirtyRef.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async () => {
    const newAudience: Audience = {
      ...conversation!.audience,
      status: "archived",
    };
    const newConversation = { ...conversation!, audience: newAudience };

    setIsArchiveLoading(true);
    try {
      await mutateAsync(newConversation);
    } finally {
      setIsArchiveLoading(false);
    }
  };

  useEffect(() => {
    if (isDirtyRef.current) return;
    setForm((prev) => ({
      ...prev,
      name: audience?.name || "",
      tags: audience?.tags?.map((tag) => ({ label: tag, value: tag })) || [],
      destinations:
        audience?.destinations?.map(
          (destination) =>
            destinations.find((d) => d._id === destination._id) || {
              name: destination.name,
              _id: destination._id,
              slug: destination.slug,
            }
        ) || [],
    }));
  }, [audience, destinations]);

  useEffect(() => {
    if (isDirtyRef.current) return;
    // Update fields based on selected destination
    setFields((prev) => ({
      ...prev,
      ...destinationFields.reduce(
        (acc, field) => {
          const value =
            typeof audience?.[field.field] === "string"
              ? (audience?.[field.field] as string)
              : "";
          return { ...acc, [field.field]: value };
        },
        {} as Record<string, string>
      ),
    }));
  }, [audience, destinationFields]);

  useEffect(() => {
    if (isDirtyRef.current) return;
    const fields =
      currentOrganization?.organization?.audienceDeliveryFields || [];

    const updatedFields: Record<string, { label: string; value: string }> = {};

    fields.forEach((field) => {
      const key = field.label.toLowerCase().replace(/\s+/g, "_"); // convert label to snake_case

      const hasAudienceFields =
        audience?.audience_delivery_fields &&
        typeof audience.audience_delivery_fields === "object";

      // get value from audience if available
      const audienceValue = hasAudienceFields
        ? (audience.audience_delivery_fields as Record<string, string>)[key]
        : undefined;

      updatedFields[key] = {
        label: field.label, // keep original label for display
        value:
          audienceValue !== undefined &&
          audienceValue !== null &&
          audienceValue !== ""
            ? audienceValue
            : field?.defaultValue, // fallback if key missing or value empty
      };
    });

    setOrgDeliveryCustomFields(updatedFields);
  }, [audience, currentOrganization?.organization?.audienceDeliveryFields]);

  // Persist draft to store on every change, but only after the user has made edits
  useEffect(() => {
    if (!isDirtyRef.current) return;
    const draft: AudienceDeliveryDraft = { form, fields, deliveryCustomFields };
    setDraft(conversationId, draft);
  }, [form, fields, deliveryCustomFields, conversationId, setDraft]);

  // fetch audience tag options
  useEffect(() => {
    const fetchTags = async () => {
      setIsTagsLoading(true);
      try {
        const data = await API.getAudienceTagOptions();
        const unique = [...new Set(data.flatMap((item) => item))];
        const cleaned = unique.filter((t) => typeof t === "string");
        const formatted = cleaned.map((t) => ({ label: t, value: t }));
        setTagOptions(formatted);
      } catch {
        setTagOptions([]);
      } finally {
        setIsTagsLoading(false);
      }
    };
    fetchTags();
  }, []);

  if (!audience) {
    return null;
  }

  const lookalikeModelOptions =
    audience.models?.map((model) => ({
      label: model.name || model.key,
      value: model.key,
    })) || [];

  return (
    <div className="flex flex-row flex-1 h-full">
      <div className="flex-0 w-80 lg:w-[36rem] h-full max-md:hidden">
        <AudienceDefinition
          conversation={conversation}
          onUpdateAudience={onUpdateAudience}
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-4">
          <Badge
            className={twMerge(
              "rounded-md text-xs font-normal mb-4",
              !audience.status || audience.status === "draft"
                ? "bg-neutral-400 text-neutral-100"
                : "",
              audience.status === "approved" && "bg-yellow-500 text-white",
              audience.status === "processed" && "bg-green-600 text-white",
              audience.status === "archived" &&
                "bg-transparent border border-red-500 text-red-500"
            )}
          >
            {uppercaseFirstLetter(audience.status || "draft")}
          </Badge>

          <form className="grid gap-4" onSubmit={handleSubmit}>
            {hasLookalikeModel &&
              featureFlags.lookalike_model_deliveries === true && (
                <div className="rounded-md border border-gray-300 bg-white p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-2">
                      <div className="text-medium sb">
                        One Time On Demand Lookalike Audience Delivery
                      </div>

                      {audience.models?.length === 1 ? (
                        <div className="mt-1 text-sm">
                          Deliver the selected lookalike model at its configured
                          percentile for the selected countries. This is a{" "}
                          <b>one-time, on-demand delivery</b> (typically
                          completed within 4-5 hours), unlike standard audience
                          deliveries which run on a recurring overnight
                          schedule.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <span className="text-sm">Select model</span>
                          <Select
                            name="lookalike_model"
                            value={
                              lookalikeModelOptions.find(
                                (option) =>
                                  option.value === selectedLookalikeModelKey
                              ) || null
                            }
                            options={lookalikeModelOptions}
                            onChange={(
                              val: { label: string; value: string } | null
                            ) => setSelectedLookalikeModelKey(val?.value)}
                            menu={{ width: "100%" }}
                          />
                        </div>
                      )}
                    </div>

                    <Button
                      type="button"
                      onClick={() =>
                        handleLookalikeModelDeliverySubmit(
                          selectedLookalikeModelKey
                        )
                      }
                      disabled={isLookalikeModelSubmitting}
                      loading={isLookalikeModelSubmitting}
                    >
                      Submit
                    </Button>
                  </div>
                </div>
              )}

            {lookalikeModelDeliveries?.length > 0 &&
              featureFlags.lookalike_model_deliveries === true && (
                <div className="rounded-md border border-gray-300 bg-white p-4">
                  <div className="text-medium sb mb-3">
                    Lookalike Audience Deliveries
                  </div>

                  {/* column headers */}
                  <div className="grid grid-cols-3 text-xs font-semibold text-gray-500 border-b border-gray-200 pb-2 mb-2">
                    <div>Model Name</div>
                    <div>Percentile</div>
                    <div>Status</div>
                  </div>

                  {/* rows */}
                  <div className="flex flex-col gap-2">
                    {lookalikeModelDeliveries.map(
                      (delivery: {
                        modelKey: string;
                        modelName: string;
                        percentile: number;
                        status: string;
                      }) => (
                        <div
                          key={delivery.modelKey}
                          className="grid grid-cols-3 text-sm border-b border-gray-200 pb-2"
                        >
                          <div>{delivery.modelName || "Unnamed Model"}</div>
                          <div>{delivery.percentile}%</div>
                          <div className="capitalize">{delivery.status}</div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

            <div className="rounded-md border border-gray-300 bg-white p-6 space-y-4">
              <div className="text-medium sb mb-3">
                Standard Audience Delivery
              </div>

              <label className="flex flex-col gap-2">
                <span className="text-small sb">Audience Name</span>
                <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
                  {audience.name_prefix && (
                    <div className="flex h-10 bg-white whitespace-nowrap text-black border border-gray-400 rounded-md px-3 py-1 items-center">
                      {audience.name_prefix}
                    </div>
                  )}
                  <Input
                    type="text"
                    placeholder="Type here"
                    name="name"
                    value={form.name || ""}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                {errors.name !== null && (
                  <ErrorMessage>{errors.name}</ErrorMessage>
                )}
              </label>

              <div className="flex  gap-4 items-center">
                {Object.entries(deliveryCustomFields)?.length > 0 ? (
                  <label className="flex flex-col">
                    <span className="text-small sb">Custom Fields</span>
                    <div className="">
                      <CustomFieldsSearchPopover
                        className="max-h-[250px]"
                        trigger={
                          <Button
                            className="mt-2 border-[1px] rounded-[6px]"
                            variant="outline"
                          >
                            Enter Custom Fields
                            <div
                              className={cn(
                                "ml-2 rounded-full bg-royal text-white w-6 h-6 text-sm flex items-center justify-center"
                              )}
                            >
                              {
                                Object.entries(deliveryCustomFields).filter(
                                  // eslint-disable-next-line @typescript-eslint/no-unused-vars
                                  ([_, field]) =>
                                    field.value && field.value.length > 0
                                ).length
                              }
                            </div>
                            <span className="ml-2">
                              {" "}
                              <ListFilterPlus size={16} />
                            </span>
                          </Button>
                        }
                        schema={Object.entries(deliveryCustomFields).map(
                          ([key, field]) => {
                            return {
                              label: field.label,
                              value: field.value || "",
                              onchange: (inputValue: string) => {
                                handleDeliveryCustomFieldFieldChange(
                                  key,
                                  inputValue
                                );
                              },
                            };
                          }
                        )}
                      />
                    </div>
                  </label>
                ) : null}

                <label className="flex flex-col gap-2 w-full">
                  <span className="text-small sb">Tags</span>
                  <div className="input p-0 h-auto min-h-10">
                    <Select
                      name="tags"
                      freeform
                      isMulti
                      placeholder="Select or Enter"
                      value={form.tags}
                      onChange={handleSelectChange("tags")}
                      options={tagOptions}
                      isLoading={isTagsLoading}
                      menu={{ width: "100%" }}
                    />
                  </div>
                  {errors.tags !== null && (
                    <ErrorMessage>{errors.tags}</ErrorMessage>
                  )}
                </label>
              </div>

              <label
                className={twMerge(
                  "flex flex-col gap-2",
                  !!audience.status &&
                    audience.status !== "draft" &&
                    audience.status !== "archived" &&
                    "opacity-50 pointer-events-none"
                )}
              >
                <span className="text-small sb">Destinations</span>
                <div className="input p-0 h-auto min-h-10">
                  <Select
                    name="destinations"
                    isMulti
                    value={form.destinations}
                    onChange={handleSelectChange("destinations")}
                    options={destinations}
                    getOptionLabel={(data: Destination) => {
                      return data.name;
                    }}
                    getOptionValue={(data: Destination) => {
                      return data._id;
                    }}
                    isSearchable
                    disabled={
                      !!audience.status &&
                      audience.status !== "draft" &&
                      audience.status !== "archived"
                    }
                  />
                </div>
                {errors.destinations !== null && (
                  <ErrorMessage>{errors.destinations}</ErrorMessage>
                )}
              </label>

              {destinationFields.length > 0 && (
                <div
                  className={twMerge(
                    "flex flex-wrap gap-2",
                    !!audience.status &&
                      audience.status !== "draft" &&
                      audience.status !== "archived" &&
                      "opacity-50 pointer-events-none"
                  )}
                >
                  {destinationFields.map((field) => (
                    <label
                      key={field.field}
                      className="flex flex-col flex-1 gap-2 min-w-[100px] relative"
                    >
                      <span className="text-small sb">{field.name}</span>
                      <Input
                        type={field.type === "number" ? "number" : "text"}
                        name={field.field}
                        value={fields[field.field] || ""}
                        onChange={handleFieldChange}
                        required
                        disabled={
                          !!audience.status &&
                          audience.status !== "draft" &&
                          audience.status !== "archived"
                        }
                      />
                      {errors[field.name] !== null && (
                        <ErrorMessage className="absolute top-full left-0 translate-y-2">
                          {errors[field.name]}
                        </ErrorMessage>
                      )}
                    </label>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2 items-center">
                {!!audience.status &&
                  audience.status !== "draft" &&
                  audience.status !== "archived" && (
                    <Button
                      type="button"
                      onClick={handleArchive}
                      className="bg-white text-red-600 border-red-600 border hover:bg-red-50"
                      loading={isArchiveLoading}
                    >
                      Archive
                    </Button>
                  )}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  loading={isSubmitting}
                >
                  {!!audience.status &&
                  audience.status !== "draft" &&
                  audience.status !== "archived"
                    ? "Save"
                    : "Submit"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export const AudienceDelivery = () => {
  const { data: conversation } = useCurrentConversation();
  const { id: conversationId } = useParams();

  if (conversation?.taxonomy?._id) {
    return <TaxonomyAudienceDelivery />;
  }
  // key isolates draft state to the conversation; switching conversations
  // remounts the form so initializers re-read the correct draft.
  return <CustomAudienceDelivery key={conversationId} />;
};
