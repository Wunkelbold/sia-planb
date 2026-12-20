import { useEffect, useRef } from "react";

import privacyTemplate from "../../../sia-backend/flask-server/static/templates/datenschutz.html?raw";
import imprintTemplate from "../../../sia-backend/flask-server/static/templates/impressum.html?raw";

import { SiteFooter, SiteHeader } from "../components/SiteLayout";

type LegalDocument = "privacy" | "imprint";

const phoneChunks = ["+49", "178", "134", "7146"];

function setupPhoneReveals(container: HTMLElement) {
  for (const host of container.querySelectorAll<HTMLElement>("[data-legal-phone]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "legal-phone-reveal";
    button.textContent = "Nummer anzeigen";
    button.setAttribute("aria-label", "Telefonnummer anzeigen");
    button.addEventListener("click", () => {
      const link = document.createElement("a");
      link.href = `tel:${phoneChunks.join("")}`;
      link.className = "legal-phone-reveal__value";
      link.textContent = [phoneChunks[0], phoneChunks[1], `${phoneChunks[2]}${phoneChunks[3]}`].join(" ");
      button.replaceWith(link);
    });
    host.replaceChildren(button);
  }
}

function legacyDocumentContent(template: string, title: string) {
  const content = template.match(/{% block content %}([\s\S]*?){% endblock %}/)?.[1] ?? "";
  return content
    .replace(/<div style="padding:50px">/, "<div>")
    .replace(`<h1>${title}</h1>`, "")
    .trim();
}

const documentDetails: Record<LegalDocument, { title: string; eyebrow: string; source: string }> = {
  privacy: {
    title: "Datenschutzerklärung",
    eyebrow: "TRANSPARENZ UND DATENSCHUTZ",
    source: legacyDocumentContent(privacyTemplate, "Datenschutzerklärung"),
  },
  imprint: {
    title: "Impressum",
    eyebrow: "ANGABEN GEMÄSS GESETZ",
    source: legacyDocumentContent(imprintTemplate, "Impressum"),
  },
};

export function LegalPage({ document: documentKind }: { document: LegalDocument }) {
  const details = documentDetails[documentKind];
  const contentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (contentRef.current) setupPhoneReveals(contentRef.current);
  }, [details.source]);

  return (
    <div className="site-shell">
      <SiteHeader />
      <main className="info-page legal-page">
        <header className="info-page__hero">
          <p className="eyebrow eyebrow--muted">{details.eyebrow}</p>
          <h1>{details.title}<span>.</span></h1>
        </header>
        <article
          className="legal-page__content"
          dangerouslySetInnerHTML={{ __html: details.source }}
          ref={contentRef}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
