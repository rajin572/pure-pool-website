"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  getPlaceDetails,
  newPlacesSessionToken,
  placesEnabled,
  searchPlaces,
  type IPlaceDetails,
  type IPlaceSuggestion,
} from "@/lib/googlePlaces";

interface AddressAutocompleteProps {
  /** The react-hook-form `field` (plus id / aria-invalid) from `FormBase`. */
  field: {
    id: string;
    name: string;
    value?: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    ref: React.Ref<HTMLInputElement>;
    "aria-invalid"?: boolean;
  };
  /** Called with the chosen place's street, postal code, city and coordinates. */
  onPick: (place: IPlaceDetails) => void;
}

const INPUT_CLASS =
  "border-[#E5E5E5]! bg-[#F5F5F5]! placeholder:text-base-color/50! outline-none! shadow-none! ring-0! text-base! py-5!";

/**
 * The "Pool Address" input with a Google Places suggestion list. It behaves as the plain
 * input when there is no key or a call fails: the user can always type everything by hand.
 */
export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({ field, onPick }) => {
  const { value: rawValue, onChange, onBlur, ...inputProps } = field;
  const value = rawValue ?? "";
  const listId = useId();
  const [items, setItems] = useState<IPlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const sessionToken = useRef(newPlacesSessionToken());
  // Only text the user typed triggers a search (not the value we fill in after a pick).
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || value.trim().length < 3 || !placesEnabled()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const found = await searchPlaces(value, sessionToken.current, controller.signal);
      if (controller.signal.aborted) return;
      setItems(found);
      setActive(-1);
      setOpen(found.length > 0);
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleChange = (text: string) => {
    typed.current = true;
    if (text.trim().length < 3) {
      setItems([]);
      setOpen(false);
    }
    onChange(text);
  };

  const pick = async (item: IPlaceSuggestion) => {
    typed.current = false;
    setOpen(false);
    setItems([]);
    const details = await getPlaceDetails(item.placeId, sessionToken.current, item.main);
    sessionToken.current = newPlacesSessionToken(); // a session ends with the details call
    if (details) onPick(details);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      void pick(items[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Input
        {...inputProps}
        value={value}
        className={INPUT_CLASS}
        placeholder="e.g. Calle de las Acacias 14, Chalet B"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setOpen(false);
          onBlur();
        }}
      />
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg"
        >
          {items.map((item, i) => (
            <li
              key={item.placeId}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown (not click) so the input keeps focus and blur doesn't close the list first
              onMouseDown={(e) => {
                e.preventDefault();
                void pick(item);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-start gap-2 px-3 py-2 text-sm ${
                i === active ? "bg-blue-50" : ""
              }`}
            >
              <MapPin className="mt-0.5 size-4 shrink-0 text-zinc-400" />
              <span className="min-w-0">
                <span className="block truncate font-medium text-zinc-900">{item.main}</span>
                {item.secondary && <span className="block truncate text-xs text-zinc-500">{item.secondary}</span>}
              </span>
            </li>
          ))}
          <li role="presentation" className="px-3 pb-1 pt-1.5 text-right text-[10px] text-zinc-400">
            Powered by Google
          </li>
        </ul>
      )}
    </div>
  );
};

export default AddressAutocomplete;
