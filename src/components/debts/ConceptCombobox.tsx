'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { isNewCustomConcept, normalizeConceptName, searchDebtConcepts } from '@/domain/debt-concept';
import { cn } from '@/lib/cn';

interface ConceptComboboxProps {
  id: string;
  value: string;
  customConcepts: readonly string[];
  invalid: boolean;
  onChange: (value: string) => void;
}

export function ConceptCombobox({ id, value, customConcepts, invalid, onChange }: ConceptComboboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  // Al abrir se muestra todo el catálogo; solo se filtra cuando se escribe.
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = `${id}-options`;
  const typed = normalizeConceptName(value);
  const options = searchDebtConcepts(isSearching ? value : '', customConcepts).map(({ concept, isCustom }) => ({
    value: concept,
    label: concept,
    tag: isCustom ? 'Tuyo' : undefined,
  }));
  if (isSearching && isNewCustomConcept(value, customConcepts)) {
    options.push({ value: typed, label: `Usar «${typed}»`, tag: 'Nuevo' });
  }
  const isExpanded = isOpen && options.length > 0;

  useEffect(() => {
    if (activeIndex >= 0) document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, listId]);

  function open() {
    if (isOpen) return;
    setIsOpen(true);
    setIsSearching(false);
    setActiveIndex(-1);
  }

  function select(concept: string) {
    onChange(concept);
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isExpanded) return open();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index < 0 && step < 0 ? options.length - 1 : (index + step + options.length) % options.length));
      return;
    }
    if (!isExpanded || (event.key !== 'Enter' && event.key !== 'Escape')) return;

    // Con la lista abierta, Enter y Escape la cierran sin enviar el formulario ni cerrar el diálogo.
    event.preventDefault();
    const active = event.key === 'Enter' ? options[activeIndex] : undefined;
    if (active) select(active.value);
    else setIsOpen(false);
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        name={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isExpanded}
        aria-controls={listId}
        aria-activedescendant={isExpanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-invalid={invalid}
        autoComplete="off"
        className="form-input pr-11"
        placeholder="Buscar o escribir…"
        maxLength={80}
        required
        value={value}
        onFocus={open}
        onClick={open}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          onChange(event.target.value);
          setIsOpen(true);
          setIsSearching(true);
          setActiveIndex(-1);
        }}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Ver conceptos"
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (isOpen) return setIsOpen(false);
          inputRef.current?.focus();
          open();
        }}
      >
        <ChevronDown className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')} aria-hidden />
      </button>
      {isExpanded && (
        <ul id={listId} role="listbox" aria-label="Conceptos" className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-surface py-1 shadow-lg">
          {options.map((option, index) => (
            <li
              key={`${option.tag}-${option.value}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === typed}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100',
                index === activeIndex && 'bg-slate-100',
                option.value === typed && 'font-semibold text-emerald-700',
              )}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(option.value)}
            >
              <span className="min-w-0 truncate">{option.label}</span>
              {option.tag && <span className="shrink-0 text-xs font-normal text-slate-500">{option.tag}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
