import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RubriqueTabs } from "../devis/RubriqueTabs";

describe("RubriqueTabs", () => {
  it("renders all three tabs", () => {
    render(<RubriqueTabs active={0} onSelect={vi.fn()} />);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it("marks the active tab as selected", () => {
    render(<RubriqueTabs active={1} onSelect={vi.fn()} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("aria-selected", "false");
  });

  it("calls onSelect with the tab index", async () => {
    const onSelect = vi.fn();
    render(<RubriqueTabs active={0} onSelect={onSelect} />);
    await userEvent.click(screen.getAllByRole("tab")[2]);
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
