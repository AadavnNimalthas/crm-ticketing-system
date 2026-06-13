import type { MetadataRoute } from "next";
import { news } from "@/lib/news";
import { getLiveArticles } from "@/lib/blog";

const base = "https://www.nimalthas.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/color-science",
    "/chroma",
    "/chroma/community",
    "/chroma/plus",
    "/pricing",
    "/demo",
    "/news",
    "/blog",
    "/support",
    "/contact",
    "/account",
    "/legal/privacy",
    "/legal/terms",
    "/legal/eula",
  ].map((path) => ({ url: `${base}${path}` }));

  const newsRoutes = news.map((a) => ({ url: `${base}/news/${a.slug}` }));
  const blogRoutes = getLiveArticles().map((a) => ({
    url: `${base}/blog/${a.slug}`,
  }));

  return [...staticRoutes, ...newsRoutes, ...blogRoutes];
}
