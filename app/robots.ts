import type { MetadataRoute } from "next";

/* Hidden routes (/lighting, /resolution, /studio-hub, unpublished
   blogs) are protected by per-page noindex meta, not listed here:
   putting them in robots.txt would advertise their existence. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://www.nimalthas.com/sitemap.xml",
  };
}
