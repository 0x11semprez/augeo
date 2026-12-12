import { describe, expect, it } from "vitest";
import { buildOutlookComposeUrl } from "../outlook";

describe("buildOutlookComposeUrl", () => {
  it("produces a valid Outlook redirect URL", () => {
    const url = buildOutlookComposeUrl("Devis DUPONT", "test@test.fr");
    expect(url).toContain("outlook.office.com/owa");
    expect(url).toContain("redirectTo=");
  });

  it("includes recipient in the target URL", () => {
    const url = buildOutlookComposeUrl("Devis DUPONT", "test@test.fr");
    const redirectParam = new URL(url).searchParams.get("redirectTo")!;
    const decoded = atob(redirectParam);
    expect(decoded).toContain("test%40test.fr");
  });

  it("includes subject in the target URL", () => {
    const url = buildOutlookComposeUrl("Devis Test", "");
    const redirectParam = new URL(url).searchParams.get("redirectTo")!;
    const decoded = atob(redirectParam);
    expect(decoded).toContain("Devis%20Test");
  });

  it("omits to param when email is empty", () => {
    const url = buildOutlookComposeUrl("Subject", "");
    const redirectParam = new URL(url).searchParams.get("redirectTo")!;
    const decoded = atob(redirectParam);
    expect(decoded).not.toContain("to=");
  });

  it("replaces + with %20 in target URL", () => {
    const url = buildOutlookComposeUrl("Devis Test Subject", "a@b.fr");
    const redirectParam = new URL(url).searchParams.get("redirectTo")!;
    const decoded = atob(redirectParam);
    expect(decoded).not.toContain("+");
  });
});
