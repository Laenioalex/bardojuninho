import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bar do Juninho",
    short_name: "Bar do Juninho",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0c",
    theme_color: "#0a0a0c",
    icons: [{ src: "/escudo.jpeg", sizes: "512x512", type: "image/jpeg" }],
  };
}
