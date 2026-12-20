import QRCode from "qrcode";

const MAX_AMOUNT_CENTS = 99_999_999_999;

export interface GiroCodeInput {
  recipient: string;
  iban: string;
  bic: string;
  amountCents?: number | null;
  remittance: string;
  purposeCode?: string;
  info?: string;
}

function cleanLine(value: string, maxLength: number, label: string): string {
  const normalized = value.replace(/[\r\n]+/g, " ").trim();
  if (normalized.length > maxLength) {
    throw new Error(`${label} ist zu lang (max. ${maxLength} Zeichen).`);
  }
  return normalized;
}

function formatEpcAmount(cents: number): string {
  if (!Number.isInteger(cents) || cents <= 0 || cents > MAX_AMOUNT_CENTS) {
    throw new Error("Betrag liegt außerhalb des EPC-Gültigkeitsbereichs.");
  }
  const euros = Math.floor(cents / 100);
  const remainder = String(cents % 100).padStart(2, "0");
  return `EUR${euros}.${remainder}`;
}

export function buildGiroCodePayload({
  recipient,
  iban,
  bic,
  amountCents = null,
  remittance,
  purposeCode = "",
  info = "",
}: GiroCodeInput): string {
  const cleanBic = cleanLine(bic.replace(/\s+/g, "").toUpperCase(), 11, "BIC");
  const cleanIban = cleanLine(iban.replace(/\s+/g, "").toUpperCase(), 34, "IBAN");
  const cleanRecipient = cleanLine(recipient, 70, "Empfänger");
  const cleanRemittance = cleanLine(remittance, 140, "Verwendungszweck");
  const cleanPurposeCode = cleanLine(purposeCode.toUpperCase(), 4, "Verwendungszweck-Code");
  const cleanInfo = info ? cleanLine(info, 70, "Zusatzinformation") : "";

  const lines = [
    "BCD",
    "002",
    "2",
    "SCT",
    cleanBic,
    cleanRecipient,
    cleanIban,
    amountCents == null ? "" : formatEpcAmount(amountCents),
    cleanPurposeCode,
    cleanRemittance,
  ];
  if (cleanInfo) lines.push(cleanInfo);
  return lines.join("\n");
}

export function parseEuroAmountToCents(input: string): number | null {
  let normalized = input.trim().replace(/[\s€]/g, "");
  if (!normalized) return null;

  if (normalized.includes(",") && normalized.includes(".")) {
    if (!/^\d+(\.\d{3})+,\d{1,2}$/.test(normalized)) return null;
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (normalized.includes(",")) {
    if (!/^\d+(,\d{1,2})?$/.test(normalized)) return null;
    normalized = normalized.replace(",", ".");
  } else if (normalized.includes(".")) {
    if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
      normalized = normalized.replace(/\./g, "");
    } else if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      return null;
    }
  } else if (!/^\d+$/.test(normalized)) {
    return null;
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) return null;

  const euros = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = euros * 100 + cents;
  if (!Number.isSafeInteger(total) || total <= 0 || total > MAX_AMOUNT_CENTS) return null;
  return total;
}

export function createQrSvgPath(text: string, quietZone = 4): { viewBoxSize: number; path: string } {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const { size, data } = qr.modules;
  const segments: string[] = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (data[y * size + x]) {
        segments.push(`M${x + quietZone} ${y + quietZone}h1v1h-1z`);
      }
    }
  }

  return {
    viewBoxSize: size + quietZone * 2,
    path: segments.join(""),
  };
}
