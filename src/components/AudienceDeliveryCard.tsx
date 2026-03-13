import { Link } from "react-router";
import { Badge } from "@/components/Badge";
import { twMerge } from "tailwind-merge";

export type Status =
  | "draft"
  | "approved"
  | "processed"
  | "archived"
  | "deleted";

export type AudienceDeliveryCardProps = {
  id?: string;
  name: string;
  updatedAt: string;
  segmentDisplay?: string;
  createdByEmail: string;
  tags: string[];
  status?: Status;
  typeLabel: string;
  estimatedSizes: string[];
  country: string;
  link?: string;
  customFields?: { label: string; value: string }[];
};

const STATUS_LABELS: Record<Status, string> = {
  draft: "Draft",
  approved: "Approved",
  processed: "Processed",
  archived: "Archived",
  deleted: "Deleted",
};

const STATUS_CLASSES: Record<Status, string> = {
  draft: "bg-neutral-600 text-neutral-100",
  approved: "bg-yellow-500 text-white",
  processed: "bg-green-600 text-white",
  archived: "bg-transparent border border-red-500 text-red-500",
  deleted: "bg-red-500 text-white",
};

function getStatusLabel(status?: string) {
  if (!status) return "-";
  return (STATUS_LABELS as Record<string, string>)[status] ?? status;
}

function StatusPill({ status }: { status?: Status }) {
  const label = getStatusLabel(status);
  return (
    <Badge
      variant="outline"
      className={twMerge(
        "rounded-lg p-1.5 font-semibold w-32 justify-center text-sm",
        status ? STATUS_CLASSES[status] : ""
      )}
    >
      {label}
    </Badge>
  );
}

export default function AudienceDeliveryCard({
  name,
  updatedAt,
  segmentDisplay,
  createdByEmail,
  tags,
  status,
  typeLabel,
  estimatedSizes,
  country,
  link,
  customFields = [],
}: AudienceDeliveryCardProps) {
  return (
    <div className="w-full bg-white border border-gray-100 rounded-lg p-4 shadow-sm text-neutral-700">
      <div className="grid grid-cols-12 gap-x-4 gap-y-3 lg:gap-y-0 items-start">
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-2 min-w-0">
          {link ? (
            <Link
              to={link}
              className="text-royal font-semibold hover:underline"
            >
              {name}
            </Link>
          ) : (
            <div className="text-royal font-semibold">{name}</div>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs ">
            <div className="">
              <span className="font-semibold">Updated at: </span>
              {updatedAt}
            </div>
            <div className="">
              <span className="font-semibold">Created by: </span>
              {createdByEmail}
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs ">
            {segmentDisplay && (
              <div className="">
                <span className="font-semibold">Segment ID: </span>
                {segmentDisplay}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-2 flex flex-col gap-2 items-start justify-start lg:justify-center">
          <StatusPill status={status} />

          {tags.length > 0 && (
            <div className="flex flex-row items-center gap-2 flex-wrap">
              {/* <span className="font-semibold">Tags:</span> */}
              <div className="flex gap-1 flex-wrap">
                {tags.map((tag, index) => (
                  <Badge key={`${tag}-${index}`} variant="gray">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="col-span-12 lg:col-span-4 grid grid-cols-2 gap-4 text-xs">
          <div className="flex flex-col gap-3">
            <div className="w-full">
              <div className="font-semibold">Type:</div>
              <div>{typeLabel}</div>
            </div>
            <div className="w-full">
              <div className="font-semibold">Country:</div>
              <div>{country}</div>
            </div>
          </div>
          <div className="flex flex-col">
            <div className="font-semibold">Destination Estimated Size:</div>
            <div className="flex flex-col">
              {estimatedSizes.length > 0 ? (
                estimatedSizes.map((line, idx) => (
                  <span key={idx} className="">
                    {line}
                  </span>
                ))
              ) : (
                <span>—</span>
              )}
            </div>
          </div>
        </div>

        {customFields.length > 0 && (
          <div className="col-span-12 lg:col-span-10 flex flex-wrap gap-2 mt-2">
            {customFields.map((cf, idx) => (
              <span
                key={`${cf.label}-${idx}`}
                className="inline-flex items-center text-xs border rounded-md px-2 py-1 "
              >
                <span className="font-semibold mr-1">{cf.label}:</span>
                <span>{cf.value}</span>
              </span>
            ))}
          </div>
        )}

        <div className="col-span-12 lg:col-span-1 flex flex-col items-end gap-2"></div>
      </div>
    </div>
  );
}
