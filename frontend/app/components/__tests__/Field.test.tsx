import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "../ui/Field";

describe("Field", () => {
  it("renders a label element by default", () => {
    const { container } = render(
      <Field label="Nom">
        <input />
      </Field>,
    );
    expect(container.querySelector("label")).toBeInTheDocument();
  });

  it("renders a div when as='div'", () => {
    const { container } = render(
      <Field label="Nom" as="div">
        <input />
      </Field>,
    );
    expect(container.querySelector("div.field")).toBeInTheDocument();
    expect(container.querySelector("label")).not.toBeInTheDocument();
  });

  it("shows required marker", () => {
    render(
      <Field label="Nom" required>
        <input />
      </Field>,
    );
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  it("hides required marker when not required", () => {
    render(
      <Field label="Nom">
        <input />
      </Field>,
    );
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("applies custom className", () => {
    const { container } = render(
      <Field label="Nom" className="span-2">
        <input />
      </Field>,
    );
    expect(container.querySelector(".field.span-2")).toBeInTheDocument();
  });
});
