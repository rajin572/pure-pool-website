import {
  Controller,
  ControllerProps,
  FieldPath,
  FieldValues,
} from "react-hook-form";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../field";
import { Input } from "../../input";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Textarea } from "../../textarea";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "../../select";
import { Checkbox } from "../../checkbox";
import { Switch } from "../../switch";
import { CalendarIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { MultiSelect } from "./MultiSelect";
import { FileUpload } from "./FileUpload";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "../../calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover";

type FormControlProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues
> = {
  name: TName;
  label?: ReactNode;
  description?: ReactNode;
  control: ControllerProps<TFieldValues, TName, TTransformedValues>["control"];
  className?: string;
};

type FormBaseProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues
> = FormControlProps<TFieldValues, TName, TTransformedValues> & {
  horizontal?: boolean;
  controlFirst?: boolean;
  children: (
    field: Parameters<
      ControllerProps<TFieldValues, TName, TTransformedValues>["render"]
    >[0]["field"] & {
      "aria-invalid": boolean;
      id: string;
    }
  ) => ReactNode;
};

export type FormControlFunc<
  ExtraProps extends Record<string, unknown> = Record<never, never>
> = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues
>(
  props: FormControlProps<TFieldValues, TName, TTransformedValues> & ExtraProps
) => ReactNode;

export function FormBase<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues
>({
  children,
  control,
  label,
  name,
  description,
  controlFirst,
  horizontal,
  className,
}: FormBaseProps<TFieldValues, TName, TTransformedValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const hasLabel = Boolean(label);
        const labelElement = (hasLabel || description) ? (
          <>
            {hasLabel && <FieldLabel className=" text-sm font-medium" htmlFor={field.name}>{label}</FieldLabel>}
            {description && <FieldDescription>{description}</FieldDescription>}
          </>
        ) : null;
        const control = children({
          ...field,
          id: field.name,
          "aria-invalid": fieldState.invalid,
        });
        const errorElem = fieldState.invalid && (
          <FieldError errors={[fieldState.error]} />
        );

        return (
          <Field
            data-invalid={fieldState.invalid}
            orientation={horizontal ? "horizontal" : undefined}
            className={className}
          >
            {controlFirst ? (
              <>
                {control}
                {labelElement && <FieldContent>{labelElement}</FieldContent>}
                {errorElem}
              </>
            ) : (
              <>
                {labelElement && <FieldContent>{labelElement}</FieldContent>}
                {control}
                {errorElem}
              </>
            )}
          </Field>
        );
      }}
    />
  );
}

/**
 * "auth" is the roomier look used by the sign-in / sign-up / reset screens: 48px tall,
 * 16px side padding, rounded-xl, a visible blue focus ring and a red error state.
 * The default variant keeps the older compact look other screens restyle themselves.
 */
type FieldVariant = "default" | "auth";

const AUTH_FIELD =
  "h-12 rounded-xl border border-zinc-300 bg-white px-4 py-0 text-base text-zinc-900 shadow-none placeholder:text-zinc-400 hover:border-zinc-400 focus-visible:border-blue-600 focus-visible:ring-3 focus-visible:ring-blue-600/15 aria-invalid:border-destructive aria-invalid:ring-destructive/15 disabled:bg-zinc-50";

export const FormInput: FormControlFunc<{
  prefix?: ReactNode;
  suffix?: ReactNode;
  inputClassName?: string;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
  variant?: FieldVariant;
  /** Browser autofill hint, e.g. "email", "name", "tel". */
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "numeric" | "decimal" | "search" | "url";
}> = (props) => {
  const { prefix, suffix, inputClassName, placeholder, disabled, type, variant = "default", autoComplete, inputMode, ...restProps } = props;
  const auth = variant === "auth";

  return (
    <FormBase {...restProps}>
      {(field) => (
        <div className="relative flex items-center">
          {prefix && (
            <div className="absolute left-3 flex items-center pointer-events-none">
              {prefix}
            </div>
          )}
          <Input
            className={cn(
              auth
                ? AUTH_FIELD
                : "border-[#E5E5E5]! bg-[#F5F5F5]! placeholder:text-base-color/50! outline-none! shadow-none! ring-0! text-base! py-5!",
              prefix && (auth ? "pl-11" : "pl-10"),
              suffix && (auth ? "pr-11" : "pr-10"),
              inputClassName
            )}
            type={type}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete={autoComplete}
            inputMode={inputMode}
            {...field}
          />
          {suffix && (
            <div className="absolute right-3 flex items-center">
              {suffix}
            </div>
          )}
        </div>
      )}
    </FormBase>
  );
};

export const FormTextarea: FormControlFunc<{
  prefix?: ReactNode;
  suffix?: ReactNode;
  inputClassName?: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
}> = (props) => {
  const { prefix, suffix, inputClassName, placeholder, rows, disabled, ...restProps } = props;

  return (
    <FormBase {...restProps}>
      {(field) => (
        <div className="relative">
          {prefix && (
            <div className="absolute left-3 top-3 flex items-start pointer-events-none">
              {prefix}
            </div>
          )}
          <Textarea
            className={cn(
              "placeholder:text-base-color/50! bg-primary-color!  border! border-base-color/30! focus:border-base-color/70! outline-none! shadow! ring-0! text-base! py-2! min-h-20",
              prefix && "pl-10",
              suffix && "pr-10",
              inputClassName
            )}
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
            {...field}
          />
          {suffix && (
            <div className="absolute right-3 top-3 flex items-start">
              {suffix}
            </div>
          )}
        </div>
      )}
    </FormBase>
  );
};

export const FormPassword: FormControlFunc<{
  prefix?: ReactNode;
  placeholder?: string;
  inputClassName?: string;
  variant?: FieldVariant;
  /** "current-password" on sign-in, "new-password" wherever a password is chosen. */
  autoComplete?: "current-password" | "new-password";
}> = (props) => {
  const { prefix, placeholder, inputClassName, variant = "default", autoComplete, ...restProps } = props;
  const auth = variant === "auth";
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  return (
    <FormBase {...restProps}>
      {(field) => (
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            {prefix && (
              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                {prefix}
              </div>
            )}
            <Input
              className={cn(
                auth
                  ? AUTH_FIELD
                  : "placeholder:text-base-color/50! bg-primary-color! border! border-base-color/30! focus:border-base-color/70! outline-none! shadow! ring-0! text-base! py-2!",
                prefix && (auth ? "pl-11" : "pl-10"),
                auth ? "pr-12" : "pr-10", // room for the eye button
                inputClassName
              )}
              type={isPasswordVisible ? "text" : "password"}
              placeholder={placeholder}
              autoComplete={autoComplete}
              {...field}
              onKeyDown={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
              onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
              onBlur={() => {
                setCapsLockOn(false);
                field.onBlur();
              }}
            />
            <button
              type="button"
              aria-label={isPasswordVisible ? "Hide password" : "Show password"}
              aria-pressed={isPasswordVisible}
              className={cn(
                "absolute top-1/2 -translate-y-1/2 rounded-md text-base-color/70 transition-colors hover:text-base-color focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40",
                auth ? "right-2 p-2.5" : "right-1.5 p-2"
              )}
              // Keep the caret in the field when the button is clicked.
              onMouseDown={(e) => e.preventDefault()}
              onClick={togglePasswordVisibility}
            >
              {isPasswordVisible ? (
                <EyeOffIcon className="size-4" />
              ) : (
                <EyeIcon className="size-4" />
              )}
            </button>
          </div>
          {capsLockOn && (
            <p role="status" className="text-xs font-medium text-amber-600">
              Caps Lock is on
            </p>
          )}
        </div>
      )}
    </FormBase>
  );
};

export const FormSelect: FormControlFunc<{
  children: ReactNode;
  placeholder?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  triggerClassName?: string;
  disabled?: boolean;
  /**
   * value -> label of the options. Base UI shows the raw value in the closed select (for example a
   * pool id) unless it knows the labels; pass this whenever the value is not the text to show.
   */
  items?: Record<string, ReactNode>;
}> = ({ children, placeholder = "Select an option", prefix, suffix, triggerClassName, disabled, items, ...props }) => {
  return (
    <FormBase {...props}>
      {({ onChange, onBlur, ...field }) => (
        <div className="relative">
          {prefix && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10">
              {prefix}
            </div>
          )}
          <Select {...field} onValueChange={onChange} disabled={disabled} items={items}>
            <SelectTrigger
              className={cn(
                "w-full bg-primary-color! border! border-base-color/30! placeholder:text-base-color/50! focus:border-base-color/70! outline-none! shadow! ring-0! text-base! py-5!",
                prefix && "pl-10",
                suffix && "pr-10",
                triggerClassName
              )}
              aria-invalid={field["aria-invalid"]}
              id={field.id}
              onBlur={onBlur}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>{children}</SelectContent>
          </Select>
          {suffix && (
            <div className="absolute right-10 top-1/2 -translate-y-1/2 z-10">
              {suffix}
            </div>
          )}
        </div>
      )}
    </FormBase>
  );
};

// FormMultiSelect component following FormBase pattern
export const FormMultiSelect: FormControlFunc<{
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
}> = ({ options, placeholder = "Select items...", prefix, suffix, ...props }) => {
  return (
    <FormBase {...props}>
      {({ onChange, value, ...field }) => (
        <div className="relative">
          {prefix && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10">
              {prefix}
            </div>
          )}
          <MultiSelect
            {...field}
            className={cn(
              prefix && "pl-10",
              suffix && "pr-10"
            )}
            options={options}
            placeholder={placeholder}
            value={value || []}
            onChange={onChange}
          />
          {suffix && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
              {suffix}
            </div>
          )}
        </div>
      )}
    </FormBase>
  );
};



export const FormCheckbox: FormControlFunc = (props) => {
  return (
    <FormBase {...props} horizontal controlFirst>
      {({ onChange, value, ...field }) => (
        <Checkbox
          className="border-secondary-color placeholder:text-base-color/50! bg-base-color/5"
          {...field}
          checked={value}
          onCheckedChange={onChange}
        />
      )}
    </FormBase>
  );
};

export const FormSwitch: FormControlFunc = (props) => {
  return (
    <FormBase {...props} horizontal>
      {({ onChange, value, ...field }) => (
        <Switch
          className="data-[state=checked]:bg-secondary-color"
          {...field}
          checked={value}
          onCheckedChange={onChange}
        />
      )}
    </FormBase>
  );
};

// FormUpload component that integrates FileUpload
export const FormUpload: FormControlFunc<{
  maxFiles?: number;
  accept?: string;
}> = ({ maxFiles = 5, accept = "image/*", ...props }) => {
  return (
    <FormBase {...props}>
      {({ onChange, value, ...field }) => (
        <FileUpload
          {...field}
          maxFiles={maxFiles}
          accept={accept}
          value={value || []}
          onChange={onChange}
        />
      )}
    </FormBase>
  );
};

const CalendarDropdown = ({
  value,
  onChange,
  options,
}: {
  value?: string | number | readonly string[];
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
  options?: { value: number; label: string; disabled: boolean }[];
  [key: string]: unknown;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const currentLabel = options?.find((o) => String(o.value) === String(value))?.label ?? String(value);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 h-7 px-2 text-sm rounded-md hover:bg-accent"
      >
        {currentLabel}
        <ChevronDownIcon className="size-3 opacity-50" />
      </button>
      {open && (
        <div
          className="absolute top-full left-0 mt-1 z-50 min-w-20 bg-popover border border-border rounded-md shadow-md overflow-y-auto"
          style={{ maxHeight: "200px" }}
          onWheel={(e) => e.stopPropagation()}
        >
          {options?.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={opt.disabled}
              className={cn(
                "w-full text-left px-3 py-1.5 text-sm hover:bg-accent cursor-pointer disabled:opacity-40 disabled:cursor-default",
                String(opt.value) === String(value) && "bg-accent font-medium"
              )}
              onClick={() => {
                onChange?.({ target: { value: String(opt.value) } } as React.ChangeEvent<HTMLSelectElement>);
                setOpen(false);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const FormDatePicker: FormControlFunc<{
  placeholder?: string;
  disablePast?: boolean;
  disableFuture?: boolean;
  formatString?: string;
  startMonth?: Date;
  endMonth?: Date;
  triggerClassName?: string;
  showText?: boolean;
  showIcon?: boolean;
}> = ({
  placeholder = "Pick a date",
  disablePast = false,
  disableFuture = false,
  formatString = "PPP",
  startMonth,
  endMonth,
  triggerClassName,
  showText = true,
  showIcon = true,
  ...props
}) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const defaultStart = disablePast
      ? new Date(today.getFullYear(), 0, 1)
      : new Date(1900, 0, 1);

    const defaultEnd = disableFuture
      ? new Date(today.getFullYear(), today.getMonth() + 1, 0)
      : new Date(today.getFullYear() + 20, 11, 31);

    const disabledDates = (date: Date) => {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      if (disablePast && d < today) return true;
      if (disableFuture && d > today) return true;
      return false;
    };

    return (
      <FormBase {...props}>
        {({ onChange, value, id, "aria-invalid": ariaInvalid }) => (
          <Popover>
            <PopoverTrigger
              id={id}
              type="button"
              aria-invalid={ariaInvalid}
              className={cn(
                "w-full placeholder:text-base-color/50! h-9 flex items-center gap-2 px-3 py-2 text-base rounded-md border border-base-color/30 bg-primary-color shadow text-left cursor-pointer",
                "focus:outline-none focus:border-base-color/70",
                "aria-invalid:border-destructive",
                !value && "text-base-color/50",
                triggerClassName
              )}
            >
              {showIcon && (
                <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              {showText && (value ? format(value as Date, formatString) : <span className="placeholder:text-base-color/50!">{placeholder}</span>)}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={value as Date | undefined}
                onSelect={onChange}
                captionLayout="dropdown"
                startMonth={startMonth ?? defaultStart}
                endMonth={endMonth ?? defaultEnd}
                components={{ Dropdown: CalendarDropdown }}
                disabled={disablePast || disableFuture ? disabledDates : undefined}
              />
            </PopoverContent>
          </Popover>
        )}
      </FormBase>
    );
  };

import { ReuseTimePicker } from "./ReuseTimePicker";

export const FormTimePicker: FormControlFunc<{
  placeholder?: string;
  formatString?: string;
  timeFormat?: "12-hour" | "24-hour";
  disablePast?: boolean;
  disable?: boolean;
  triggerClassName?: string;
}> = ({
  placeholder = "Select a time",
  formatString = "hh:mm aa",
  timeFormat = "12-hour",
  disablePast = false,
  disable = false,
  triggerClassName,
  ...props
}) => {
    return (
      <FormBase {...props}>
        {({ onChange, value }) => (
          <ReuseTimePicker
            value={value as Date | undefined}
            onChange={onChange}
            placeholder={placeholder}
            formatString={formatString}
            timeFormat={timeFormat}
            disablePast={disablePast}
            disable={disable}
            triggerClassName={triggerClassName}
          />
        )}
      </FormBase>
    );
  };

export { default as ReuseableForm } from "./ReuseableForm";
export { SelectItem } from "../../select";
