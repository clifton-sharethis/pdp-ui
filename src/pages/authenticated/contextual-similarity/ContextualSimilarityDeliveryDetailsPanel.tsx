import dayjs from "dayjs";

import { Input } from "@/components/Input";
import type { ContextualSimilarityDetailForm } from "@/models/ContextualSimilarityModel";

import {
  labelForDeliveryDestination,
  parseSimilarUrlPrefixedName,
} from "./deliveryConstants";

function formatDeliveryDate(value: number | string | undefined): string {
  if (value === undefined || value === null || value === "") return "—";
  if (typeof value === "number") {
    return dayjs(value).format("MMM D, YYYY h:mm A");
  }
  const asNum = Number(value);
  if (
    !Number.isNaN(asNum) &&
    String(value).trim() !== "" &&
    /^\d+$/.test(String(value).trim())
  ) {
    return dayjs(asNum).format("MMM D, YYYY h:mm A");
  }
  const d = dayjs(value);
  return d.isValid() ? d.format("MMM D, YYYY h:mm A") : String(value);
}

function displayNum(n: number | undefined): string {
  if (n === undefined || Number.isNaN(n)) return "—";
  return n.toLocaleString();
}

function displayStr(s: string | undefined): string {
  if (s === undefined || s === "") return "—";
  return s;
}

/**
 * Read-only delivery metadata from API.
 */
export function ContextualSimilarityDeliveryDetailsPanel({
  form,
}: {
  form: ContextualSimilarityDetailForm;
}) {
  const nameParts = parseSimilarUrlPrefixedName(form.name);

  const dd = form.deliveryDetails;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-white p-6 space-y-4">
        <div className="flex gap-6">
          <div className="w-2/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Similar URL Name
            </span>
            {nameParts ? (
              <div className="flex flex-col gap-1">
                <div
                  className="flex h-10 max-w-full items-center whitespace-nowrap rounded-[0.375rem] border border-neutral-300 bg-white px-3 py-1 text-sm text-neutral-100 opacity-50 cursor-not-allowed"
                  title={nameParts.prefix}
                >
                  <span className="truncate">{nameParts.prefix}</span>
                </div>
                <Input
                  type="text"
                  className="min-w-[12rem] flex-1"
                  value={nameParts.suffix}
                  disabled
                  aria-label="Similar URL name suffix"
                />
              </div>
            ) : (
              <Input type="text" value={form.name} disabled />
            )}
          </div>
          <div className="w-1/3" aria-hidden />
        </div>

        <div className="flex gap-6">
          <div className="w-2/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Campaign Objective
            </span>
            <Input type="text" value={form.campaignObjective} disabled />
          </div>
          <div className="w-1/3" aria-hidden />
        </div>

        <div className="flex gap-6">
          <div className="w-2/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Delivery Destination
            </span>
            <Input
              type="text"
              value={labelForDeliveryDestination(form.deliveryDestination)}
              disabled
            />
          </div>
          <div className="w-1/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Delivery Date
            </span>
            <Input
              type="text"
              value={formatDeliveryDate(dd?.deliveryDate)}
              disabled
            />
          </div>
        </div>

        <div className="flex gap-6">
          <div className="w-2/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Target path
            </span>
            <Input
              type="text"
              value={displayStr(dd?.deliveryPath?.target)}
              disabled
            />
          </div>
          <div className="w-1/3 space-y-2">
            <span className="text-sm font-semibold text-neutral-100">
              Target size
            </span>
            <Input
              type="text"
              value={displayNum(dd?.deliverySize?.target)}
              disabled
            />
          </div>
        </div>
      </div>
    </div>
  );
}
