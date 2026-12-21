const title = "Staylit – Keep your screen awake";
const description = "Set a timer to keep your screen awake. Watch the lake, listen to the water, or catch a few fish.";
const theme = "#151d4a";

const site = new URL(process.env.HOSTINGER_URL || "https://staylit.jacob-alspaw.com/");
if (site.protocol !== "https:" || site.href !== site.origin + "/") {
  throw new Error("HOSTINGER_URL must be an HTTPS site root");
}

const imageAlt = "Staylit – Keep your screen awake. A pixel-art cat fishes beside a mountain lake at sunset.";

export default defineNuxtConfig({
  compatibilityDate: "2025-09-01",
  experimental: { payloadExtraction: false },
  devtools: { enabled: false },
  css: ["@fontsource-variable/outfit", "@fontsource-variable/dm-sans", "~/assets/main.css"],

  app: {
    head: {
      title,
      htmlAttrs: { lang: "en" },

      meta: [
        { name: "description", content: description },
        { name: "theme-color", content: theme },
        { name: "application-name", content: "Staylit" },

        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "Staylit" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black" },

        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Staylit" },
        { property: "og:url", content: site.href },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: new URL("social-preview.png", site).href },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: imageAlt },

        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: new URL("twitter-card.png", site).href },
        { name: "twitter:image:alt", content: imageAlt },
      ],

      link: [
        { rel: "canonical", href: site.href },

        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        ...[16, 32, 48].map((size) => ({
          rel: "icon" as const,
          type: "image/png",
          sizes: size + "x" + size,
          href: "/favicon-" + size + "x" + size + ".png",
        })),
        { rel: "icon", type: "image/svg+xml", sizes: "any", href: "/favicon.svg" },

        ...[120, 152, 167].map((size) => ({
          rel: "apple-touch-icon" as const,
          sizes: size + "x" + size,
          href: "/icons/apple-touch-icon-" + size + ".png",
        })),
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },

        { rel: "mask-icon", href: "/icons/pinned-tab.svg", color: "#e79626" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
  },
});
