import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FrenchTimeInput } from "../ui/FrenchTimeInput";

describe("FrenchTimeInput", () => {
  it("renders with given value", () => {
    render(<FrenchTimeInput value="14:30" onValueChange={vi.fn()} />);
    expect(screen.getByDisplayValue("14:30")).toBeInTheDocument();
  });

  it("auto-formats input with colon", async () => {
    const onValueChange = vi.fn();
    render(<FrenchTimeInput value="" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox");
    await userEvent.type(input, "1430");
    expect(onValueChange).toHaveBeenCalledWith("14:30");
  });

  it("calls onValueChange with empty string when cleared", async () => {
    const onValueChange = vi.fn();
    render(<FrenchTimeInput value="14:30" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox");
    await userEvent.clear(input);
    expect(onValueChange).toHaveBeenCalledWith("");
  });

  it("validates on blur with valid time", async () => {
    const onValueChange = vi.fn();
    render(<FrenchTimeInput value="" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox");
    await userEvent.type(input, "0830");
    await userEvent.tab();
    expect(onValueChange).toHaveBeenCalledWith("08:30");
  });

  it("sets validity message on blur with invalid time", async () => {
    render(<FrenchTimeInput value="" onValueChange={vi.fn()} />);
    const input = screen.getByRole("textbox") as HTMLInputElement;
    await userEvent.type(input, "25");
    await userEvent.tab();
    expect(input.validationMessage).toBeTruthy();
  });

  it("validates against min time", async () => {
    const onValueChange = vi.fn();
    render(
      <FrenchTimeInput value="" min="10:00" onValueChange={onValueChange} />,
    );
    const input = screen.getByRole("textbox") as HTMLInputElement;
    await userEvent.type(input, "0800");
    expect(input.validationMessage).toBeTruthy();
  });

  it("accepts time at or after min", async () => {
    const onValueChange = vi.fn();
    render(
      <FrenchTimeInput value="" min="10:00" onValueChange={onValueChange} />,
    );
    const input = screen.getByRole("textbox");
    await userEvent.type(input, "1030");
    expect(onValueChange).toHaveBeenCalledWith("10:30");
  });

  it("calls onValueChange with empty on blur when empty", async () => {
    const onValueChange = vi.fn();
    render(<FrenchTimeInput value="" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox");
    await userEvent.click(input);
    await userEvent.tab();
    expect(onValueChange).toHaveBeenCalledWith("");
  });
});
