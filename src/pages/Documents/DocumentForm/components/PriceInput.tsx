import { useState } from "react";
import { parsePrice, fmtPrice } from "../utils";

export default function PriceInput({
  value,
  onChange,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  className?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [raw, setRaw] = useState("");

  function handleFocus() {
    setRaw(value > 0 ? String(value) : "");
    setFocused(true);
  }

  function handleBlur() {
    onChange(parsePrice(raw));
    setFocused(false);
  }

  const display = focused ? raw : value > 0 ? fmtPrice(value) : "";

  return (
    <input
      type="text"
      inputMode="decimal"
      className={className}
      value={display}
      placeholder="0,00"
      onChange={(e) => setRaw(e.target.value)}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
}
