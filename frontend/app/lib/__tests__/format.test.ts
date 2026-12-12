import { describe, expect, it, vi } from "vitest";
import {
  autoFormatDateInput,
  autoFormatTimeInput,
  formatEuros,
  formatFrenchDate,
  formatFrenchTime,
  isValidFrenchTime,
  parseFrenchDate,
  sanitizeFileNamePart,
  toISODate,
  todayFR,
  todayISO,
} from "../format";

describe("formatFrenchDate", () => {
  it("converts ISO to DD/MM/YYYY", () => {
    expect(formatFrenchDate("1990-05-24")).toBe("24/05/1990");
  });

  it("passes empty string through", () => {
    expect(formatFrenchDate("")).toBe("");
  });
});

describe("formatFrenchTime", () => {
  it("converts HH:MM to HHhMM", () => {
    expect(formatFrenchTime("14:30")).toBe("14h30");
  });

  it("passes empty string through", () => {
    expect(formatFrenchTime("")).toBe("");
  });
});

describe("toISODate", () => {
  it("formats a Date as YYYY-MM-DD with zero-padding", () => {
    expect(toISODate(new Date(2024, 0, 5))).toBe("2024-01-05");
  });

  it("handles December correctly", () => {
    expect(toISODate(new Date(2023, 11, 31))).toBe("2023-12-31");
  });
});

describe("todayISO", () => {
  it("returns today in ISO format", () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("todayFR", () => {
  it("returns today in French format", () => {
    expect(todayFR()).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});

describe("parseFrenchDate", () => {
  it("parses a valid DD/MM/YYYY date", () => {
    expect(parseFrenchDate("24/05/1990")).toBe("1990-05-24");
  });

  it("returns empty string for invalid format", () => {
    expect(parseFrenchDate("2405/1990")).toBe("");
    expect(parseFrenchDate("abc")).toBe("");
    expect(parseFrenchDate("")).toBe("");
  });

  it("returns empty string for non-existent date", () => {
    expect(parseFrenchDate("31/02/2024")).toBe("");
  });

  it("returns empty string for wrong-length parts", () => {
    expect(parseFrenchDate("1/05/1990")).toBe("");
    expect(parseFrenchDate("01/5/1990")).toBe("");
    expect(parseFrenchDate("01/05/90")).toBe("");
  });

  it("rejects non-numeric parts", () => {
    expect(parseFrenchDate("ab/cd/efgh")).toBe("");
  });
});

describe("autoFormatDateInput", () => {
  it("inserts slashes at positions 2 and 4", () => {
    expect(autoFormatDateInput("24052024")).toBe("24/05/2024");
  });

  it("strips non-digits", () => {
    expect(autoFormatDateInput("24/05")).toBe("24/05");
  });

  it("handles partial input", () => {
    expect(autoFormatDateInput("24")).toBe("24");
    expect(autoFormatDateInput("240")).toBe("24/0");
  });

  it("truncates to 8 digits", () => {
    expect(autoFormatDateInput("240520241")).toBe("24/05/2024");
  });
});

describe("autoFormatTimeInput", () => {
  it("inserts colon at position 2", () => {
    expect(autoFormatTimeInput("1430")).toBe("14:30");
  });

  it("handles partial input", () => {
    expect(autoFormatTimeInput("14")).toBe("14");
    expect(autoFormatTimeInput("143")).toBe("14:3");
  });

  it("truncates to 4 digits", () => {
    expect(autoFormatTimeInput("14305")).toBe("14:30");
  });

  it("strips non-digits", () => {
    expect(autoFormatTimeInput("14:30")).toBe("14:30");
  });
});

describe("isValidFrenchTime", () => {
  it("accepts valid times", () => {
    expect(isValidFrenchTime("00:00")).toBe(true);
    expect(isValidFrenchTime("23:59")).toBe(true);
    expect(isValidFrenchTime("14:30")).toBe(true);
  });

  it("rejects invalid times", () => {
    expect(isValidFrenchTime("24:00")).toBe(false);
    expect(isValidFrenchTime("12:60")).toBe(false);
    expect(isValidFrenchTime("1:30")).toBe(false);
    expect(isValidFrenchTime("")).toBe(false);
    expect(isValidFrenchTime("abc")).toBe(false);
  });
});

describe("sanitizeFileNamePart", () => {
  it("replaces non-alphanumeric characters with underscores", () => {
    expect(sanitizeFileNamePart("Dupont-Martin")).toBe("Dupont_Martin");
  });

  it("returns 'devis' for empty result", () => {
    expect(sanitizeFileNamePart("")).toBe("devis");
    expect(sanitizeFileNamePart("---")).toBe("___");
  });

  it("keeps alphanumeric characters", () => {
    expect(sanitizeFileNamePart("Jean123")).toBe("Jean123");
  });
});

describe("formatEuros", () => {
  it("formats a number as EUR currency", () => {
    const result = formatEuros(1234.5);
    expect(result).toContain("1");
    expect(result).toContain("234");
    expect(result).toContain("€");
  });

  it("formats zero", () => {
    const result = formatEuros(0);
    expect(result).toContain("0");
    expect(result).toContain("€");
  });
});
