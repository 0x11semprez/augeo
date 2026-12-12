import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { initialData } from "../../lib/constants";
import type { Operateur } from "../../lib/types";
import { SejourSection } from "../devis/SejourSection";

const operateurs: Operateur[] = [
  { nom: "Martin", email: "martin@test.fr", telephone: "0100000000" },
];

describe("SejourSection", () => {
  const defaultProps = {
    data: initialData,
    operateurs,
    updateField: vi.fn(),
    toggleMention: vi.fn(),
  };

  it("renders date and time fields", () => {
    render(<SejourSection {...defaultProps} />);
    expect(screen.getByText(/date d.admission/i)).toBeInTheDocument();
    expect(screen.getByText(/heure d.admission/i)).toBeInTheDocument();
    expect(screen.getByText(/opérateur funéraire/i)).toBeInTheDocument();
  });

  it("renders operateur field with datalist", () => {
    render(<SejourSection {...defaultProps} />);
    expect(
      screen.getByPlaceholderText("Pompes Funèbres Martin"),
    ).toBeInTheDocument();
    const options = document
      .getElementById("operateurs-options")
      ?.querySelectorAll("option");
    expect(options).toHaveLength(1);
  });

  it("renders mention checkboxes", () => {
    render(<SejourSection {...defaultProps} />);
    expect(
      screen.getByText("Paiement par chèque au départ"),
    ).toBeInTheDocument();
    expect(screen.getByText("Très grand")).toBeInTheDocument();
  });

  it("calls toggleMention on checkbox change", async () => {
    const toggleMention = vi.fn();
    render(<SejourSection {...defaultProps} toggleMention={toggleMention} />);
    await userEvent.click(screen.getByText("Très grand"));
    expect(toggleMention).toHaveBeenCalledWith("tresGrand", true);
  });

  it("calls updateField on operateur change", async () => {
    const updateField = vi.fn();
    render(<SejourSection {...defaultProps} updateField={updateField} />);
    const input = screen.getByPlaceholderText("Pompes Funèbres Martin");
    await userEvent.type(input, "X");
    expect(updateField).toHaveBeenCalledWith("operateur", "X");
  });
});
