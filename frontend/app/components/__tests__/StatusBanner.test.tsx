import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBanner } from "../devis/StatusBanner";

describe("StatusBanner", () => {
  it("renders nothing when status is null", () => {
    const { container } = render(<StatusBanner status={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders error message", () => {
    render(<StatusBanner status={{ type: "error", message: "Erreur test" }} />);
    const el = screen.getByRole("status");
    expect(el).toHaveTextContent("Erreur test");
    expect(el.className).toContain("error");
  });

  it("renders success message", () => {
    render(
      <StatusBanner status={{ type: "success", message: "Devis généré" }} />,
    );
    const el = screen.getByRole("status");
    expect(el).toHaveTextContent("Devis généré");
    expect(el.className).toContain("success");
  });
});
