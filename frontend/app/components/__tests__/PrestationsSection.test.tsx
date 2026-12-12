import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PrestationsSection } from "../devis/PrestationsSection";

const prestations = [
  { Code: "P01", Libelle: "Transport", PrixTTC: 150 },
  { Code: "P02", Libelle: "Cercueil", PrixTTC: 800 },
];

describe("PrestationsSection", () => {
  it("shows loading state", () => {
    render(
      <PrestationsSection
        prestations={[]}
        selectedPrestations={{}}
        selectedCount={0}
        isLoading
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(/chargement/i)).toBeInTheDocument();
  });

  it("shows empty state when no prestations", () => {
    render(
      <PrestationsSection
        prestations={[]}
        selectedPrestations={{}}
        selectedCount={0}
        isLoading={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(/aucune prestation/i)).toBeInTheDocument();
  });

  it("renders prestations with prices", () => {
    render(
      <PrestationsSection
        prestations={prestations}
        selectedPrestations={{}}
        selectedCount={0}
        isLoading={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("Transport")).toBeInTheDocument();
    expect(screen.getByText("Cercueil")).toBeInTheDocument();
  });

  it("displays selected count", () => {
    render(
      <PrestationsSection
        prestations={prestations}
        selectedPrestations={{ P01: true }}
        selectedCount={1}
        isLoading={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(/1 sélectionnée$/)).toBeInTheDocument();
  });

  it("pluralizes count correctly", () => {
    render(
      <PrestationsSection
        prestations={prestations}
        selectedPrestations={{ P01: true, P02: true }}
        selectedCount={2}
        isLoading={false}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText(/2 sélectionnées$/)).toBeInTheDocument();
  });

  it("calls onToggle when checkbox clicked", async () => {
    const onToggle = vi.fn();
    render(
      <PrestationsSection
        prestations={prestations}
        selectedPrestations={{}}
        selectedCount={0}
        isLoading={false}
        onToggle={onToggle}
      />,
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: /transport/i }),
    );
    expect(onToggle).toHaveBeenCalledWith("P01");
  });
});
