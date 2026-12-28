import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { TAPE_PROJECTS } from "@/data/tapes";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticViews: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/?view=archive`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/?view=crew`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/?view=news`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/?view=credits`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  const episodeEntries: MetadataRoute.Sitemap = TAPE_PROJECTS.map((tape) => ({
    url: `${SITE_URL}/?view=work&tape=${tape.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.9,
  }));

  return [...staticViews, ...episodeEntries];
}
