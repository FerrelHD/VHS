import type { MetadataRoute } from "next";
import { TAPE_PROJECTS } from "@/data/tapes";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vhs-portfolio.vercel.app";
  const now = new Date();

  const staticViews: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/?view=archive`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/?view=crew`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/?view=news`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/?view=credits`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  const episodeEntries: MetadataRoute.Sitemap = TAPE_PROJECTS.map((tape) => ({
    url: `${siteUrl}/?view=work&tape=${tape.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.9,
  }));

  return [...staticViews, ...episodeEntries];
}
