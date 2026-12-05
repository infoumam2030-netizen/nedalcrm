import type { MetadataRoute } from "next";

// Private application. robots/noindex reduce exposure only; authentication is the real control.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
