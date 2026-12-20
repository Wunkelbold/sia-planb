import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { SiteFooter, SiteHeader } from "../components/SiteLayout";
import { copyText } from "../lib/clipboard";
import {
  buildGiroCodePayload,
  createQrSvgPath,
  parseEuroAmountToCents,
} from "../lib/girocode";

const donation = {
  recipient: "Studenteninitiative Albstadt e.V.",
  iban: "DE22 6535 1260 0134 0575 34",
  bic: "SOLADES1BAL",
  bank: "Sparkasse Zollernalb",
  purpose: "Spende SIA",
  email: "info@sia-planb.de",
  register: "Vereinsregister 400419, Amtsgericht Stuttgart",
} as const;

const presetAmounts = [
  { label: "25 €", cents: 2500 },
  { label: "50 €", cents: 5000 },
  { label: "100 €", cents: 10000 },
  { label: "250 €", cents: 25000 },
] as const;

type CopyField = "recipient" | "iban" | "bic" | "purpose" | "bank";

const bankDetails: Array<{ field: CopyField; label: string; value: string; mono?: boolean }> = [
  { field: "recipient", label: "Empfänger", value: donation.recipient },
  { field: "iban", label: "IBAN", value: donation.iban, mono: true },
  { field: "bic", label: "BIC", value: donation.bic, mono: true },
  { field: "purpose", label: "Verwendungszweck", value: donation.purpose },
  { field: "bank", label: "Bank", value: donation.bank },
];

function formatEuro(cents: number): string {
  return (cents / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

function CopyIcon() {
  return (
    <svg
      aria-hidden="true"
      className="donation-copy-button__icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z" />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h6" />
    </svg>
  );
}

export function DonationPage() {
  const [searchParams] = useSearchParams();
  const monthly = searchParams.get("art") === "monatlich";
  const [amountChoice, setAmountChoice] = useState<number | "custom" | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [copyError, setCopyError] = useState("");
  const customInputRef = useRef<HTMLInputElement>(null);

  const customAmountCents = parseEuroAmountToCents(customAmount);
  const customAmountInvalid = amountChoice === "custom" && customAmount.trim() !== "" && customAmountCents === null;
  const selectedAmountCents = amountChoice === "custom" ? customAmountCents : amountChoice;

  const giroCodePayload = useMemo(() => buildGiroCodePayload({
    recipient: donation.recipient,
    iban: donation.iban,
    bic: donation.bic,
    amountCents: selectedAmountCents,
    remittance: donation.purpose,
  }), [selectedAmountCents]);
  const qr = useMemo(() => createQrSvgPath(giroCodePayload), [giroCodePayload]);
  const qrLabel = selectedAmountCents
    ? `GiroCode für eine Überweisung über ${formatEuro(selectedAmountCents)} an ${donation.recipient}`
    : `GiroCode für eine Überweisung an ${donation.recipient}`;

  async function handleCopy(field: CopyField, label: string, value: string) {
    setCopyError("");
    try {
      await copyText(value);
      setCopiedField(field);
      setCopyStatus(`${label} kopiert.`);
    } catch {
      setCopiedField(null);
      setCopyStatus("");
      setCopyError(`${label} konnte nicht kopiert werden. Bitte markiere den Wert manuell.`);
    }
  }

  function choosePreset(cents: number) {
    setAmountChoice((current) => (current === cents ? null : cents));
  }

  function chooseCustomAmount() {
    setAmountChoice("custom");
    customInputRef.current?.focus();
  }

  const receiptMailto = `mailto:${donation.email}?subject=${encodeURIComponent("Zuwendungsbestätigung anfragen")}`;

  return (
    <div className="site-shell">
      <SiteHeader />
      <main className="info-page donation-page">
        <header className="info-page__hero">
          <p className="eyebrow eyebrow--muted">SPENDEN FÜR DAS PLAN B</p>
          <h1>Jetzt unterstützen<span>.</span></h1>
          <p>
            Per Banküberweisung kommt deine Spende ohne Plattformgebühren direkt beim Verein an –
            einmalig oder als Dauerauftrag.
          </p>
        </header>

        <div className="donation-facts">
          <div className="donation-fact">
            <span className="donation-fact__label">Empfänger</span>
            <strong>{donation.recipient}</strong>
            <span>Poststraße 6 · 72458 Albstadt</span>
          </div>
          <div className="donation-fact">
            <span className="donation-fact__label">Verein</span>
            <strong>Gemeinnützig &amp; eingetragen</strong>
            <span>{donation.register}</span>
          </div>
          <div className="donation-fact">
            <span className="donation-fact__label">Spendenweg</span>
            <strong>Direkt per Banküberweisung</strong>
            <span>Keine Plattformgebühren, keine Zahlungsdienste</span>
          </div>
        </div>

        <section aria-labelledby="donation-flow-title" className="donation-flow" id="bank">
          <div className="participation-section__heading">
            <p className="eyebrow eyebrow--muted">SPENDENWEG</p>
            <h2 id="donation-flow-title">So kommt deine Spende an<span>.</span></h2>
          </div>

          <div className="donation-flow__grid">
            <div className="donation-flow__panel">
              <div aria-label="Spendenart" className="donation-mode-switch" role="group">
                <Link
                  aria-current={!monthly ? "true" : undefined}
                  className={`donation-mode-switch__link${!monthly ? " donation-mode-switch__link--active" : ""}`}
                  to="/spenden#bank"
                >
                  Einmalig
                </Link>
                <Link
                  aria-current={monthly ? "true" : undefined}
                  className={`donation-mode-switch__link${monthly ? " donation-mode-switch__link--active" : ""}`}
                  to="/spenden?art=monatlich#bank"
                >
                  Monatlich
                </Link>
              </div>

              {monthly && (
                <p className="donation-monthly-note">
                  Für eine monatliche Spende richte in deinem Online-Banking einen Dauerauftrag mit den
                  unten stehenden Daten ein. Der GiroCode eignet sich für eine einmalige Überweisung.
                </p>
              )}

              <fieldset className="donation-amount">
                <legend>Betrag wählen <span>optional</span></legend>
                <div className="donation-amount__chips">
                  {presetAmounts.map((preset) => {
                    const selected = amountChoice === preset.cents;
                    return (
                      <button
                        aria-pressed={selected}
                        className={`donation-amount__chip${selected ? " donation-amount__chip--selected" : ""}`}
                        key={preset.cents}
                        onClick={() => choosePreset(preset.cents)}
                        type="button"
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <button
                    aria-pressed={amountChoice === "custom"}
                    className={`donation-amount__chip${amountChoice === "custom" ? " donation-amount__chip--selected" : ""}`}
                    onClick={chooseCustomAmount}
                    type="button"
                  >
                    Anderer Betrag
                  </button>
                </div>
                {amountChoice === "custom" && (
                  <label className="donation-amount__custom">
                    <span>Eigener Betrag</span>
                    <span className="donation-amount__input-wrap">
                      <input
                        aria-describedby={customAmountInvalid ? "donation-custom-amount-error" : undefined}
                        aria-invalid={customAmountInvalid}
                        autoComplete="off"
                        inputMode="decimal"
                        onChange={(event) => setCustomAmount(event.target.value)}
                        placeholder="z. B. 30,00"
                        ref={customInputRef}
                        value={customAmount}
                      />
                      <span aria-hidden="true">€</span>
                    </span>
                  </label>
                )}
                {customAmountInvalid && (
                  <p className="donation-amount__error" id="donation-custom-amount-error" role="alert">
                    Bitte gib einen gültigen Betrag ein (höchstens 999.999.999,99 €).
                  </p>
                )}
                <p className="donation-amount__hint">
                  Du kannst den Betrag auch erst in deinem Online-Banking eintragen.
                </p>
              </fieldset>

              <div className="donation-bank">
                <h3>Überweisen<span>.</span></h3>
                <dl className="donation-bank-details">
                  {bankDetails.map((detail) => (
                    <div className="donation-bank-row" key={detail.field}>
                      <dt>{detail.label}</dt>
                      <dd>
                        <span className={`donation-bank-row__value${detail.mono ? " donation-bank-row__value--mono" : ""}`}>
                          {detail.value}
                        </span>
                        <button
                          aria-label={`${detail.label} kopieren`}
                          className={`donation-copy-button${copiedField === detail.field ? " donation-copy-button--copied" : ""}`}
                          onClick={() => void handleCopy(detail.field, detail.label, detail.value)}
                          type="button"
                        >
                          <CopyIcon />
                          <span>{copiedField === detail.field ? "Kopiert" : "Kopieren"}</span>
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                {copyStatus && <p className="donation-copy-status" role="status">{copyStatus}</p>}
                {copyError && <p className="action-feedback action-feedback--error" role="alert">{copyError}</p>}
              </div>

              <p className="donation-flow__notice">
                Die Überweisung erfolgt in deinem eigenen Online-Banking. Diese Seite speichert keine
                Zahlungsdaten und keine Beträge.
              </p>
            </div>

            <aside aria-label="GiroCode" className="donation-qr-card">
              <p className="eyebrow eyebrow--muted">GIROCODE</p>
              <div className="donation-qr-card__frame">
                <svg
                  aria-label={qrLabel}
                  className="donation-qr-card__svg"
                  role="img"
                  shapeRendering="crispEdges"
                  viewBox={`0 0 ${qr.viewBoxSize} ${qr.viewBoxSize}`}
                >
                  <rect fill="#ffffff" height={qr.viewBoxSize} width={qr.viewBoxSize} />
                  <path d={qr.path} fill="#111111" />
                </svg>
              </div>
              <p className="donation-qr-card__summary">
                {selectedAmountCents != null
                  ? `Überweisung über ${formatEuro(selectedAmountCents)}`
                  : "Betrag in der Banking-App eintragen"}
              </p>
              <p className="donation-qr-card__copy">
                GiroCode mit der Banking-App scannen: Empfänger, IBAN, Verwendungszweck und – falls
                gewählt – Betrag sind ausgefüllt. Bitte vor dem Absenden prüfen.
              </p>
              <small>
                Der QR-Code wird in deinem Browser aus den Bankdaten erzeugt. Es werden keine Daten an
                einen Server gesendet.
              </small>
            </aside>
          </div>
        </section>

        <div className="donation-info-grid">
          <section aria-labelledby="donation-receipt-title" className="donation-info-card">
            <p className="eyebrow eyebrow--muted">SPENDENBESCHEINIGUNG</p>
            <h2 id="donation-receipt-title">Zuwendungsbestätigung<span>.</span></h2>
            <p>
              Bis 300 € genügt dem Finanzamt in der Regel dein Kontoauszug oder Überweisungsbeleg. Für
              höhere Spenden oder wenn du eine Zuwendungsbestätigung brauchst, schreib uns eine E-Mail an{" "}
              <a href={receiptMailto}>{donation.email}</a> mit deinem Namen, deiner Adresse und der
              Spendensumme. Wir stellen sie dir nach Prüfung manuell aus.
            </p>
          </section>
          <section aria-labelledby="donation-privacy-title" className="donation-info-card">
            <p className="eyebrow eyebrow--muted">DEINE DATEN</p>
            <h2 id="donation-privacy-title">Keine Eingaben nötig<span>.</span></h2>
            <p>
              Für eine Überweisung gibst du auf dieser Website keine Daten ein. Name, Betrag und
              Verwendungszweck erhält der Verein über den Kontoauszug – so, wie bei jeder Überweisung.
              Details findest du in der <Link to="/datenschutz">Datenschutzerklärung</Link>.
            </p>
          </section>
        </div>

        <section aria-labelledby="donation-faq-title" className="donation-faq-section">
          <div className="participation-section__heading">
            <p className="eyebrow eyebrow--muted">HÄUFIGE FRAGEN</p>
            <h2 id="donation-faq-title">Gut zu wissen<span>.</span></h2>
          </div>
          <div className="donation-faq">
            <details className="donation-faq__item">
              <summary>Wofür wird meine Spende eingesetzt?</summary>
              <p>
                Deine Spende unterstützt die ehrenamtliche Arbeit der Studenteninitiative Albstadt e.V.
                und hilft, das Plan B als Treffpunkt und Veranstaltungsort für Studierende zu erhalten.
              </p>
            </details>
            <details className="donation-faq__item">
              <summary>Warum Banküberweisung?</summary>
              <p>
                So kommt deine Spende ohne Plattformgebühren direkt beim Verein an. Diese Seite bindet
                keinen Zahlungsdienstleister ein.
              </p>
            </details>
            <details className="donation-faq__item">
              <summary>Was ist der GiroCode?</summary>
              <p>
                Der GiroCode ist ein QR-Code nach EPC-Standard. Deine Banking-App kann ihn scannen und
                die Überweisungsdaten automatisch übernehmen. Die Überweisung gibst du weiterhin selbst
                in deiner Banking-App frei.
              </p>
            </details>
            <details className="donation-faq__item">
              <summary>Erhalte ich eine Bestätigung?</summary>
              <p>
                Bis 300 € genügt in der Regel dein Kontoauszug oder Überweisungsbeleg. Eine
                Zuwendungsbestätigung stellen wir dir auf Anfrage per E-Mail an{" "}
                <a href={`mailto:${donation.email}`}>{donation.email}</a> aus.
              </p>
            </details>
            <details className="donation-faq__item">
              <summary>Ich habe eine Frage zu meiner Spende.</summary>
              <p>
                Schreib uns gerne an <a href={`mailto:${donation.email}`}>{donation.email}</a>.
              </p>
            </details>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
