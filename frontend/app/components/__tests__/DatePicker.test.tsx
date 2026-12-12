import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "../ui/DatePicker";

describe("DatePicker", () => {
  it("renders with formatted value", () => {
    render(
      <DatePicker
        value="2024-01-15"
        label="Date test"
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByDisplayValue("15/01/2024")).toBeInTheDocument();
  });

  it("renders with empty value", () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    expect(screen.getByPlaceholderText("JJ/MM/AAAA")).toBeInTheDocument();
  });

  it("auto-formats date input with slashes", async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker value="" label="Date test" onValueChange={onValueChange} />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA");
    await userEvent.type(input, "15012024");
    expect(onValueChange).toHaveBeenCalledWith("2024-01-15");
  });

  it("calls onValueChange with empty when cleared", async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        value="2024-01-15"
        label="Date test"
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByDisplayValue("15/01/2024");
    await userEvent.clear(input);
    expect(onValueChange).toHaveBeenCalledWith("");
  });

  it("validates against min date", async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        value=""
        label="Date test"
        min="2024-06-01"
        minMessage="Date trop ancienne"
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA") as HTMLInputElement;
    await userEvent.type(input, "15012024");
    expect(input.validationMessage).toBe("Date trop ancienne");
  });

  it("validates against max date", async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        value=""
        label="Date test"
        max="2023-12-31"
        maxMessage="Date trop récente"
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA") as HTMLInputElement;
    await userEvent.type(input, "15012024");
    expect(input.validationMessage).toBe("Date trop récente");
  });

  it("sets invalid message on blur with partial input", async () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA") as HTMLInputElement;
    await userEvent.type(input, "150");
    await userEvent.tab();
    expect(input.validationMessage).toContain("JJ/MM/AAAA");
  });

  it("clears validity on blur with empty input", async () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA") as HTMLInputElement;
    await userEvent.click(input);
    await userEvent.tab();
    expect(input.validationMessage).toBe("");
  });

  it("toggles calendar popover", async () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    const toggle = screen.getByRole("button", {
      name: /ouvrir le calendrier/i,
    });
    await userEvent.click(toggle);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("navigates months in calendar", async () => {
    render(
      <DatePicker
        value="2024-06-15"
        label="Date test"
        onValueChange={vi.fn()}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir le calendrier/i }),
    );
    expect(screen.getByText(/Juin 2024/)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /mois suivant/i }),
    );
    expect(screen.getByText(/Juillet 2024/)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /mois précédent/i }),
    );
    expect(screen.getByText(/Juin 2024/)).toBeInTheDocument();
  });

  it("picks a date from calendar", async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        value="2024-06-15"
        label="Date test"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir le calendrier/i }),
    );
    await userEvent.click(screen.getByRole("button", { name: /20 juin/i }));
    expect(onValueChange).toHaveBeenCalledWith("2024-06-20");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes calendar on Escape", async () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir le calendrier/i }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes calendar on click outside", async () => {
    render(
      <div>
        <DatePicker value="" label="Date test" onValueChange={vi.fn()} />
        <button type="button">Outside</button>
      </div>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir le calendrier/i }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("disables days outside min/max range", async () => {
    render(
      <DatePicker
        value="2024-06-15"
        label="Date test"
        min="2024-06-10"
        max="2024-06-20"
        onValueChange={vi.fn()}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: /ouvrir le calendrier/i }),
    );
    const day5 = screen.getByRole("button", { name: "5 juin 2024" });
    expect(day5).toBeDisabled();
    const day25 = screen.getByRole("button", { name: "25 juin 2024" });
    expect(day25).toBeDisabled();
  });

  it("validates on blur with invalid date", async () => {
    render(
      <DatePicker value="" label="Date test" onValueChange={vi.fn()} />,
    );
    const input = screen.getByPlaceholderText("JJ/MM/AAAA") as HTMLInputElement;
    await userEvent.type(input, "31022024");
    await userEvent.tab();
    expect(input.validationMessage).toBeTruthy();
  });
});
