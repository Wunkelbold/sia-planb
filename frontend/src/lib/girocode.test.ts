import { describe, expect, it } from "vitest";

import {
  buildGiroCodePayload,
  createQrSvgPath,
  parseEuroAmountToCents,
} from "./girocode";

describe("girocode", () => {
  it("builds an EPC069-12 payload with amount", () => {
    const payload = buildGiroCodePayload({
      recipient: "Studenteninitiative Albstadt e.V.",
      iban: "DE22 6535 1260 0134 0575 34",
      bic: "SOLADES1BAL",
      amountCents: 5000,
      remittance: "Spende SIA",
    });

    expect(payload.split("\n")).toEqual([
      "BCD",
      "002",
      "2",
      "SCT",
      "SOLADES1BAL",
      "Studenteninitiative Albstadt e.V.",
      "DE22653512600134057534",
      "EUR50.00",
      "",
      "Spende SIA",
    ]);
  });

  it("leaves the amount empty when none is selected", () => {
    const payload = buildGiroCodePayload({
      recipient: "Studenteninitiative Albstadt e.V.",
      iban: "DE22 6535 1260 0134 0575 34",
      bic: "SOLADES1BAL",
      amountCents: null,
      remittance: "Spende SIA",
    });

    expect(payload.split("\n")[7]).toBe("");
    expect(payload.split("\n")[9]).toBe("Spende SIA");
  });

  it("parses German and dot-decimal amounts", () => {
    expect(parseEuroAmountToCents("25,50")).toBe(2550);
    expect(parseEuroAmountToCents("25.5")).toBe(2550);
    expect(parseEuroAmountToCents("25")).toBe(2500);
    expect(parseEuroAmountToCents(" 1.000,00 € ")).toBe(100000);
    expect(parseEuroAmountToCents("999999999,99")).toBe(99999999999);
  });

  it("rejects empty, zero, malformed and oversized amounts", () => {
    expect(parseEuroAmountToCents("")).toBeNull();
    expect(parseEuroAmountToCents("0")).toBeNull();
    expect(parseEuroAmountToCents("12,345")).toBeNull();
    expect(parseEuroAmountToCents("abc")).toBeNull();
    expect(parseEuroAmountToCents("-5")).toBeNull();
    expect(parseEuroAmountToCents("1000000000")).toBeNull();
  });

  it("renders an SVG path with a quiet zone", () => {
    const qr = createQrSvgPath("BCD\n002\n2\nSCT\nSOLADES1BAL\nSpende SIA");
    expect(qr.viewBoxSize).toBeGreaterThan(21);
    expect(qr.path.startsWith("M4 4h1v1h-1z")).toBe(true);
  });
});
