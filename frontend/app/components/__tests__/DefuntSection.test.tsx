import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { initialData } from "../../lib/constants";
import { DefuntSection } from "../devis/DefuntSection";

describe("DefuntSection", () => {
  const defaultProps = {
    data: initialData,
    villeSuggestions: ["Nanterre", "Rueil"],
    updateField: vi.fn(),
  };

  it("renders all identity fields", () => {
    render(<DefuntSection {...defaultProps} />);
    expect(screen.getByText("Civilité")).toBeInTheDocument();
    expect(screen.getByText(/^Nom$/)).toBeInTheDocument();
    expect(screen.getByText(/^Prénom$/)).toBeInTheDocument();
  });

  it("renders measurement fields", () => {
    render(<DefuntSection {...defaultProps} />);
    expect(screen.getByText("Taille (cm)")).toBeInTheDocument();
    expect(screen.getByText("Épaulement (cm)")).toBeInTheDocument();
  });

  it("calls updateField on name change", async () => {
    const updateField = vi.fn();
    render(<DefuntSection {...defaultProps} updateField={updateField} />);
    const nomInput = screen.getByPlaceholderText("DUPONT");
    await userEvent.type(nomInput, "A");
    expect(updateField).toHaveBeenCalledWith("nom", "A");
  });

  it("renders ville suggestions in datalist", () => {
    render(<DefuntSection {...defaultProps} />);
    const options = document
      .getElementById("villes-options")
      ?.querySelectorAll("option");
    expect(options).toHaveLength(2);
  });

  it("renders civilite select with M and Mme", () => {
    render(<DefuntSection {...defaultProps} />);
    const select = screen.getByDisplayValue("M");
    expect(select).toBeInTheDocument();
    expect(select.querySelectorAll("option")).toHaveLength(2);
  });
});
