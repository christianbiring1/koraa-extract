"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { CheckIcon, ChevronDownIcon } from "./icons";

export type SelectOptionItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectOptionGroup = {
  label: string;
  options: SelectOptionItem[];
};

export function SelectDropdown({
  name,
  defaultValue = "",
  value,
  onValueChange,
  options = [],
  groups,
  endOptions = [],
  placeholder,
  ariaLabel,
  className = "",
  placement = "down",
  disabled = false,
}: {
  name?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  options?: SelectOptionItem[];
  groups?: SelectOptionGroup[];
  endOptions?: SelectOptionItem[];
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  placement?: "down" | "up";
  disabled?: boolean;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const current = value !== undefined ? value : internal;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const allOptions = [
    ...options,
    ...(groups ? groups.flatMap((group) => group.options) : []),
    ...endOptions,
  ];
  const selected = allOptions.find((option) => option.value === current);
  const displayLabel = selected?.label ?? placeholder ?? current;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const timer = window.setTimeout(() => {
      const menu = rootRef.current?.querySelector<HTMLElement>(
        '[role="listbox"]'
      );
      const target =
        menu?.querySelector<HTMLButtonElement>(
          '[role="option"][aria-selected="true"]'
        ) ??
        menu?.querySelector<HTMLButtonElement>(
          '[role="option"]:not(:disabled)'
        );
      target?.focus();
    }, 0);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, [open]);

  function choose(next: string) {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key === "ArrowDown" ||
      event.key === "ArrowUp" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      if (!open) {
        event.preventDefault();
        setOpen(true);
      }
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(
      rootRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="option"]:not(:disabled)'
      ) ?? []
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + delta + items.length) % items.length;
    items[nextIndex]?.focus();
  }

  function renderOption(option: SelectOptionItem) {
    const isSelected = option.value === current;
    return (
      <button
        key={option.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={option.disabled}
        className={`ui-select-option ${isSelected ? "is-selected" : ""}`}
        onClick={() => choose(option.value)}
      >
        <span>{option.label}</span>
        {isSelected && <CheckIcon className="ui-select-check" />}
      </button>
    );
  }

  return (
    <div
      className={`ui-select ${open ? "is-open" : ""} ${className}`.trim()}
      ref={rootRef}
    >
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={triggerRef}
        type="button"
        className="ui-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
        onClick={() => setOpen((state) => !state)}
        onKeyDown={onTriggerKeyDown}
      >
        <span
          className={`ui-select-value ${selected ? "" : "is-placeholder"}`}
        >
          {displayLabel}
        </span>
        <ChevronDownIcon className="ui-select-chevron" />
      </button>

      {open && (
        <div
          id={menuId}
          role="listbox"
          aria-label={ariaLabel}
          className={`ui-select-menu ${placement === "up" ? "is-up" : ""}`}
          onKeyDown={onMenuKeyDown}
        >
          {options.map(renderOption)}
          {groups?.map((group) => (
            <div key={group.label} role="group" aria-label={group.label}>
              <div className="ui-select-group-label">{group.label}</div>
              {group.options.map(renderOption)}
            </div>
          ))}
          {endOptions.map(renderOption)}
        </div>
      )}
    </div>
  );
}
