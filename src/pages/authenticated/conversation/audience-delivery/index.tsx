import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormEventHandler, useState, useEffect, useMemo } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import { Badge } from "@/components/Badge";
import Button from "@/components/Button";
import ErrorMessage from "@/components/ErrorMessage";
import { Input } from "@/components/Input";
import Select from "@/components/Select";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useOrganizationDestinations from "@/hooks/useOrganizationDestinations";
import { API } from "@/lib/services/api";
import { uppercaseFirstLetter } from "@/lib/valueFormatters";
import { Audience } from "@/models/Audience";
import { Conversation } from "@/models/Conversation";
import { Destination } from "@/models/Destination";
import {
  getConversationQueryKey,
} from "@/queries/conversation";

import { TaxonomyAudienceDelivery } from "../taxonomy-audience-delivery";

interface Form {
  name: string;
  tags: {
    label: string;
    value: string;
  }[];
  destinations: {
    name: string;
    slug: string;
    _id: string;
  }[];
}

const CustomAudienceDelivery = () => {
  const queryClient = useQueryClient();
  const params = useParams();
  const conversationId = params.id as string;
  const { data: conversation } = useCurrentConversation();
  const audience = conversation?.audience;
  const destinations = useOrganizationDestinations();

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

  const [isArchiveLoading, setIsArchiveLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState<Form>({
    name: "",
    tags: [],
    destinations: [],
  });

  // fields depending on selected destination
  const [fields, setFields] = useState<Record<string, string>>({});

  const [errors, setErrors] = useState<Record<string, string | null>>({
    name: null,
    tags: null,
    destinations: null,
  });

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
    setForm((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleFieldChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFields((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSelectChange = (name: string) => (newValue: string[]) => {
    setForm((prev) => ({
      ...prev,
      [name]: newValue,
    }));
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

  if (!audience) {
    return null;
  }

  return (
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

          {errors.name !== null && <ErrorMessage>{errors.name}</ErrorMessage>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-small sb">Tags</span>
          <div className="input p-0 h-auto min-h-10">
            <Select
              name="tags"
              freeform
              isMulti
              value={form.tags}
              onChange={handleSelectChange("tags")}
            />
          </div>
          {errors.tags !== null && <ErrorMessage>{errors.tags}</ErrorMessage>}
        </label>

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
                preset="error"
                className="bg-white text-red-600 border-red-600 border hover:bg-red-50"
                loading={isArchiveLoading}
              >
                Archive
              </Button>
            )}
          <Button type="submit" disabled={isSubmitting} loading={isSubmitting}>
            {!!audience.status &&
            audience.status !== "draft" &&
            audience.status !== "archived"
              ? "Save"
              : "Submit"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export const AudienceDelivery = () => {
  const { data: conversation } = useCurrentConversation();

  if (conversation?.taxonomy?._id) {
    return <TaxonomyAudienceDelivery />;
  }
  return <CustomAudienceDelivery />;
};
