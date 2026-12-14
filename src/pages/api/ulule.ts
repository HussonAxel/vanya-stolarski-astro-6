import type { APIRoute } from "astro";
import { sizedImageUrl } from "../../lib/image-url";
import { getUluleCampaignCard } from "../../lib/ulule";

export const prerender = false;

export const GET: APIRoute = async () => {
  const campaign = await getUluleCampaignCard();
  const coverSrc = campaign.coverSrc.startsWith("/")
    ? campaign.coverSrc
    : sizedImageUrl(campaign.coverSrc, 560);

  return Response.json(
    { ...campaign, coverSrc },
    {
      headers: {
        "Cache-Control": "public, s-maxage=14400, stale-while-revalidate=86400",
      },
    },
  );
};
