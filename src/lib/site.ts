/** Endereço público do site (links de convocação, cookie seguro). */
export function urlDoSite() {
  const padrao = process.env.NODE_ENV === "production" ? "https://bardojuninho.com.br" : "http://localhost:3000";
  return (process.env.SITE_URL || padrao).replace(/\/$/, "");
}
