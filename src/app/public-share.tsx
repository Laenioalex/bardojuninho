"use client";

import { useState } from "react";

export function PublicShare({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");

  async function copyLink() {
    const url = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setManualLink("");
      setMessage("Link copiado.");
    } catch {
      setManualLink(url);
      setMessage("Selecione o endereço abaixo para copiar.");
    }
  }

  return (
    <div className="club-share">
      <button className="action club-share-button" type="button" onClick={copyLink}>
        Copiar link <span aria-hidden="true">↗</span>
      </button>
      <span className="club-share-message" role="status">{message}</span>
      {manualLink && (
        <input
          type="url"
          aria-label="Endereço da ficha"
          value={manualLink}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}
