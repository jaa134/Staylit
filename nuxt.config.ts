const title = "Staylit – Keep your screen awake";
const description = "Set a timer to keep your screen awake. Watch the lake, listen to the water, or catch a few fish.";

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
        { name: "theme-color", content: "#151d4a" },
        { name: "application-name", content: "Staylit" },
      ],
      link: [{ rel: "icon", href: "/sun.svg", type: "image/svg+xml" }],
    },
  },
});
