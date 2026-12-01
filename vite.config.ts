import react from "@vitejs/plugin-react";
import { defineConfig, type HtmlTagDescriptor, type Plugin } from "vite";

const socialImagePath = "/images/cloud-certification-lab-mark.png";
const socialImageAlt = "Cloud Certification Lab logo";

function parsePublicSiteUrl(value: string | undefined) {
  if (!value) return undefined;
  const url = URL.parse(value);
  if (!url || !/^https:\/\/[^/]/i.test(value) || /[\s\\?#]/.test(value) || url.username || url.password) {
    throw new Error("PUBLIC_SITE_URL must be an absolute HTTPS URL without credentials, a query, or a fragment.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}

function socialMetadata(siteUrl: URL | undefined): Plugin {
  const imageUrl = siteUrl ? new URL(socialImagePath.slice(1), siteUrl).href : socialImagePath;
  return {
    name: "study-lab-social-metadata",
    transformIndexHtml() {
      const tags: HtmlTagDescriptor[] = [
        { tag: "meta", attrs: { property: "og:image", content: imageUrl }, injectTo: "head" },
        { tag: "meta", attrs: { property: "og:image:alt", content: socialImageAlt }, injectTo: "head" },
        { tag: "meta", attrs: { name: "twitter:image", content: imageUrl }, injectTo: "head" },
        { tag: "meta", attrs: { name: "twitter:image:alt", content: socialImageAlt }, injectTo: "head" },
      ];
      if (siteUrl) {
        tags.push(
          { tag: "link", attrs: { rel: "canonical", href: siteUrl.href }, injectTo: "head" },
          { tag: "meta", attrs: { property: "og:url", content: siteUrl.href }, injectTo: "head" },
        );
      }
      return tags;
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), socialMetadata(command === "build" ? parsePublicSiteUrl(process.env.PUBLIC_SITE_URL) : undefined)],
  server: {
    allowedHosts: ["macbook.lamancha-gar.ts.net"],
    hmr: { port: 24679 },
  },
  build: {
    outDir: "dist",
  },
}));
