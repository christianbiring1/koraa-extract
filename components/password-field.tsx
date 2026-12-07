"use client";

import { useState } from "react";
import { useI18n } from "./i18n-provider";
import { EyeIcon, EyeOffIcon } from "./icons";

function strengthOf(value: string): 0 | 1 | 2 | 3 {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/i.test(value) && /\d/.test(value)) score += 1;
  if (/[^a-z0-9]/i.test(value)) score += 1;
  return Math.min(3, Math.max(1, score)) as 1 | 2 | 3;
}

export function PasswordField({
  name,
  autoComplete,
  placeholder,
  minLength,
  maxLength = 72,
  showStrength = false,
}: {
  name: string;
  autoComplete: string;
  placeholder: string;
  minLength?: number;
  maxLength?: number;
  showStrength?: boolean;
}) {
  const { m } = useI18n();
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const strength = strengthOf(value);
  const strengthLabels = [
    "",
    m.auth.strengthFair,
    m.auth.strengthGood,
    m.auth.strengthStrong,
  ];

  return (
    <div className="password-field">
      <div className="password-input">
        <input
          type={visible ? "text" : "password"}
          name={name}
          required
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={
            visible ? m.auth.hidePassword : m.auth.showPassword
          }
          tabIndex={-1}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div className="password-strength">
          <span className={`strength-${strength}`}>
            {[1, 2, 3].map((level) => (
              <i key={level} className={level <= strength ? "is-on" : ""} />
            ))}
          </span>
          <small>{strengthLabels[strength]}</small>
        </div>
      )}
    </div>
  );
}
