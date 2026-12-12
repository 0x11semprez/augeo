import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InitialesSection } from "../devis/InitialesSection";

describe("InitialesSection", () => {
  it("renders with given value", () => {
    render(<InitialesSection value="JD" onChange={vi.fn()} />);
    expect(screen.getByDisplayValue("JD")).toBeInTheDocument();
  });

  it("calls onChange with uppercased value", async () => {
    const onChange = vi.fn();
    render(<InitialesSection value="" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    await userEvent.type(input, "a");
    expect(onChange).toHaveBeenCalledWith("A");
  });
});
