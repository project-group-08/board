import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://pg-8.ru",
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
