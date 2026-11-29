import { createFileRoute } from "@tanstack/react-router";
import { Sahay } from "@/components/Sahay";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sahay — Voice-first emergency helper" },
      { name: "description", content: "Say “Help” for spoken first-aid steps, live location and one-tap emergency alerts." },
      { property: "og:title", content: "Sahay — Voice-first emergency helper" },
      { property: "og:description", content: "Say “Help” for spoken first-aid steps, live location and one-tap emergency alerts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Sahay,
});
