import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SubmitBar } from "../devis/SubmitBar";

describe("SubmitBar", () => {
  const defaultProps = {
    isSubmitting: false,
    canStartOver: false,
    onNouveauDevis: vi.fn(),
    onOuvrirOutlook: vi.fn(),
  };

  it("renders the submit button", () => {
    render(<SubmitBar {...defaultProps} />);
    expect(
      screen.getByRole("button", { name: /générer le devis/i }),
    ).toBeInTheDocument();
  });

  it("disables submit button when submitting", () => {
    render(<SubmitBar {...defaultProps} isSubmitting />);
    expect(
      screen.getByRole("button", { name: /génération en cours/i }),
    ).toBeDisabled();
  });

  it("hides 'Nouveau devis' button when canStartOver is false", () => {
    render(<SubmitBar {...defaultProps} />);
    expect(
      screen.queryByRole("button", { name: /nouveau devis/i }),
    ).not.toBeInTheDocument();
  });

  it("shows 'Nouveau devis' button when canStartOver is true", () => {
    render(<SubmitBar {...defaultProps} canStartOver />);
    expect(
      screen.getByRole("button", { name: /nouveau devis/i }),
    ).toBeInTheDocument();
  });

  it("calls onNouveauDevis when clicked", async () => {
    const onNouveauDevis = vi.fn();
    render(
      <SubmitBar
        {...defaultProps}
        canStartOver
        onNouveauDevis={onNouveauDevis}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /nouveau devis/i }),
    );
    expect(onNouveauDevis).toHaveBeenCalledOnce();
  });

  it("calls onOuvrirOutlook when clicked", async () => {
    const onOuvrirOutlook = vi.fn();
    render(<SubmitBar {...defaultProps} onOuvrirOutlook={onOuvrirOutlook} />);
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir outlook/i }),
    );
    expect(onOuvrirOutlook).toHaveBeenCalledOnce();
  });
});
