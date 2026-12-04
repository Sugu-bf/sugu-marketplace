// @vitest-environment jsdom
/**
 * QuantitySelector — the buyer types a quantity (a bulk order of 1 000 units
 * is not 999 clicks on « + »), kept between min and max once the field is
 * left or Enter is pressed.
 */
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuantitySelector } from "../quantity-selector";

function Controlled({ initial = 1, min = 1, max = 500, onChange = () => {} }: {
  initial?: number;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <QuantitySelector
      value={value}
      min={min}
      max={max}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

function field(): HTMLInputElement {
  return screen.getByRole("textbox", { name: "Quantité" }) as HTMLInputElement;
}

describe("QuantitySelector", () => {
  it("is a numeric field the buyer can type in", () => {
    render(<Controlled />);
    const input = field();
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("pattern", "[0-9]*");
    expect(input.value).toBe("1");
  });

  it("applies a typed quantity when the field is left", () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "120" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(field());
    expect(onChange).toHaveBeenCalledWith(120);
    expect(field().value).toBe("120");
  });

  it("applies a typed quantity on Enter", () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "42" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(42);
  });

  it("keeps a typed quantity within max", () => {
    const onChange = vi.fn();
    render(<Controlled max={500} onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "10000" } });
    fireEvent.blur(field());
    expect(onChange).toHaveBeenCalledWith(500);
    expect(field().value).toBe("500");
    expect(screen.getByRole("button", { name: "Augmenter la quantité" })).toBeDisabled();
  });

  it("keeps a typed quantity within min", () => {
    const onChange = vi.fn();
    render(<Controlled initial={10} min={5} onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "0" } });
    fireEvent.blur(field());
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it("drops what is not a digit, and restores the value when nothing is typed", () => {
    const onChange = vi.fn();
    render(<Controlled initial={3} onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "1a2" } });
    expect(field().value).toBe("12");
    fireEvent.change(field(), { target: { value: "" } });
    fireEvent.blur(field());
    expect(onChange).not.toHaveBeenCalled();
    expect(field().value).toBe("3");
  });

  it("restores the value on Escape", () => {
    const onChange = vi.fn();
    render(<Controlled initial={3} onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "99" } });
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(field().value).toBe("3");
    fireEvent.blur(field());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("still steps with the buttons", () => {
    render(<Controlled initial={2} max={3} />);
    fireEvent.click(screen.getByRole("button", { name: "Augmenter la quantité" }));
    expect(field().value).toBe("3");
    expect(screen.getByRole("button", { name: "Augmenter la quantité" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Diminuer la quantité" }));
    expect(field().value).toBe("2");
  });
});
