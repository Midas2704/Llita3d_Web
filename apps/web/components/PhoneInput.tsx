"use client";

const PREFIJO = "+569";

type Props = {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
};

export default function PhoneInput({ value, onChange, required, className }: Props) {
  const digitos = value.startsWith(PREFIJO) ? value.slice(PREFIJO.length) : value.replace(/\D/g, "");

  function manejarCambio(e: React.ChangeEvent<HTMLInputElement>) {
    const nuevosDigitos = e.target.value.replace(/\D/g, "").slice(0, 8);
    onChange(nuevosDigitos ? `${PREFIJO}${nuevosDigitos}` : "");
  }

  return (
    <div
      className={`mt-1 flex items-center rounded-lg border border-border bg-surface transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 ${className ?? ""}`}
    >
      <span className="select-none pl-3 pr-1 py-2 text-sm text-muted-foreground">{PREFIJO}</span>
      <input
        type="tel"
        inputMode="numeric"
        required={required}
        minLength={8}
        maxLength={8}
        value={digitos}
        onChange={manejarCambio}
        placeholder="12345678"
        className="w-full rounded-r-lg bg-transparent py-2 pr-3 outline-none"
      />
    </div>
  );
}
