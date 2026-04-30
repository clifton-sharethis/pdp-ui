import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import {
  contextualSimilarityDetailFormToPayload,
  type CandidateUrlItem,
  type ContextualSimilarityDetailForm,
} from "@/models/ContextualSimilarityModel";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/** Demo fixture matching API shape (sent as snake_case via request layer). */
const DEMO_PROCESSED_CANDIDATE_URLS: CandidateUrlItem[] = [
  {
    canonicalUrl:
      "https://bleedingcool.com/tv/dawsons-creek-star-joshua-jackson-on-van-der-beeks-passing-reunion",
    score: 1,
    users: 142,
    usersPct: 0.0006090029506360649,
    events: 208,
    eventsPct: 0.00016918175407317274,
  },
  {
    canonicalUrl:
      "https://deadline.com/2026/03/joshua-jackson-james-van-der-beek-tribute-1236748728",
    score: 1,
    users: 21686,
    usersPct: 0.09300590132037818,
    events: 186360,
    eventsPct: 0.15158034465902148,
  },
  {
    canonicalUrl:
      "https://fox11online.com/news/entertainment/joshua-jackson-breaks-silence-james-van-der-beek-death-gritty-dawsons-creek-dont-trust-the-b-in-apartment-23",
    score: 0.6732343712915545,
    users: 16,
    usersPct: 0.00006862005077589464,
    events: 36,
    eventsPct: 0.000029281457435741436,
  },
  {
    canonicalUrl: "https://movieweb.com/joshua-jackson-james-van-der-beek-death",
    score: 0.5154549553796398,
    users: 191,
    usersPct: 0.0008191518561372422,
    events: 468,
    eventsPct: 0.00038065894666463863,
  },
  {
    canonicalUrl:
      "https://people.com/joshua-jackson-breaks-silence-on-james-van-der-beek-death-11922693",
    score: 0.4,
    users: 2157,
    usersPct: 0.009250840595225296,
    events: 7972,
    eventsPct: 0.006484216074381409,
  },
  {
    canonicalUrl:
      "https://www.usmagazine.com/celebrity-news/news/joshua-jackson-breaks-silence-on-james-van-der-beeks-death",
    score: 1,
    users: 56755,
    usersPct: 0.24340818636161876,
    events: 763650,
    eventsPct: 0.6211329158556652,
  },
  {
    canonicalUrl:
      "https://www.yahoo.com/entertainment/celebrity/article/you-could-not-drag-me-back-to-25-joshua-jackson-is-loving-being-47-gray-hair-and-all-215705186.html",
    score: 0.98,
    users: 109650,
    usersPct: 0.4702617854735529,
    events: 177774,
    eventsPct: 0.14459671706059715,
  },
  {
    canonicalUrl:
      "https://www.yahoo.com/entertainment/celebrity/articles/joshua-jackson-breaks-silence-james-125215825.html",
    score: 0.9,
    users: 14811,
    usersPct: 0.06352072325261096,
    events: 32632,
    eventsPct: 0.02654201441786429,
  },
  {
    canonicalUrl:
      "https://www.yahoo.com/entertainment/tv/articles/james-van-der-beek-became-163017622.html",
    score: 0.6,
    users: 2443,
    usersPct: 0.010477424002844411,
    events: 4614,
    eventsPct: 0.0037529067946808605,
  },
  {
    canonicalUrl:
      "https://www.yahoo.com/entertainment/videos/joshua-jackson-admits-james-van-223000055.html",
    score: 0.2,
    users: 6,
    usersPct: 0.000025732519040960487,
    events: 29,
    eventsPct: 0.000023587840712125045,
  },
];

/** Demo-only: PUT model as processed with fixture candidate URLs. Toggle off in ContextualSimilarityDetailPage header. */
export function DemoProcessButton({
  form,
  modelId,
}: {
  form: ContextualSimilarityDetailForm;
  modelId: string;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const selectedUrls = DEMO_PROCESSED_CANDIDATE_URLS.map((r) => r.canonicalUrl);
      const body = contextualSimilarityDetailFormToPayload(form, {
        status: "processed",
        candidateUrls: DEMO_PROCESSED_CANDIDATE_URLS,
        selectedUrls,
      });
      return API.updateContextualSimilarityModel(modelId, body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModel", modelId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["contextualSimilarityModels"],
      });
      toast.success("Demo process applied (processed + candidate URLs).");
    },
    onError: () => {
      toast.error("Could not apply demo process.");
    },
  });

  return (
    <Button
      variant="outline"
      type="button"
      loading={mutation.isPending}
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
    >
      Demo Process
    </Button>
  );
}
