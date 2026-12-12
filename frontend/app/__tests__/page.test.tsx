import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "../page";

vi.mock("next/image", () => ({
  default: ({ priority, ...rest }: Record<string, unknown>) => {
    void priority;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...rest} />;
  },
}));

vi.mock("../lib/api", () => ({
  fetchPrestations: vi
    .fn()
    .mockResolvedValue([{ Code: "P01", Libelle: "Transport", PrixTTC: 150 }]),
  fetchOperateurs: vi
    .fn()
    .mockResolvedValue([
      { nom: "Martin", email: "m@test.fr", telephone: "01" },
    ]),
  fetchVilles: vi.fn().mockResolvedValue(["Nanterre"]),
}));

vi.mock("../lib/download", () => ({
  downloadBlob: vi.fn(),
}));


beforeEach(() => {
  vi.clearAllMocks();
});

describe("Home page", () => {
  it("renders the form header", async () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { name: /nouveau devis/i }),
    ).toBeInTheDocument();
  });

  it("renders all rubrique tabs", () => {
    render(<Home />);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("toggles christophe mode", async () => {
    render(<Home />);
    const toggle = screen.getByRole("button", { name: /christophe/i });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("switches tabs on click", async () => {
    render(<Home />);
    const tabs = screen.getAllByRole("tab");
    await userEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
  });

  it("shows prestations after loading", async () => {
    render(<Home />);
    expect(await screen.findByText("Transport")).toBeInTheDocument();
  });

  it("renders outlook button", () => {
    render(<Home />);
    expect(
      screen.getByRole("button", { name: /ouvrir outlook/i }),
    ).toBeInTheDocument();
  });
});
