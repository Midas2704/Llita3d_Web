"use client";

import { useId, useState } from "react";

type PasswordInputProps = {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  autoComplete?: string;
};

export default function PasswordInput({
  value,
  onChange,
  required,
  className,
  autoComplete,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const id = useId();

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required={required}
        autoComplete={autoComplete}
        className={`${className ?? ""} pr-16`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
      >
        {visible ? "Ocultar" : "Ver"}
      </button>
    </div>
  );
}
