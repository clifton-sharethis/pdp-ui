import { ActionDelta, TaxonomyAudiencesSuggestion } from "@/models/HistoryItem/Common";

export default function TaxonomyAudiencesChangeDisplay({
  delta,
}: {
  delta: ActionDelta;
}) {
  const additions = (delta.additions as TaxonomyAudiencesSuggestion[]) || [];
  const removals = (delta.removals as TaxonomyAudiencesSuggestion[]) || [];

  const allAudiences = [...(additions || []), ...(removals || [])];

  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {allAudiences.map((audience) => (
        <span
          key={audience._id}
          className="bg-neutral-500 rounded px-2 py-1 text-small sb text-neutral-200"
        >
          {audience.name}
        </span>
      ))}
    </div>
  );
}
