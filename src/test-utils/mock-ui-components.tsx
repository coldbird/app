/**
 * Centralized mocks for @/components/ui/* (shadcn/ui) primitives.
 *
 * Each UI component is mocked with a minimal HTML stub that preserves
 * essential props (children, onClick, disabled, open, value, etc.) so
 * tests can query and interact with them without the real Radix UI runtime.
 *
 * ---------------------------------------------------------------------------
 * HOW TO USE
 * ---------------------------------------------------------------------------
 * In jest.setup.ts, these are auto-applied globally via jest.mock() calls.
 * Individual test files should NOT re-mock these components unless they need
 * a specialized override (in that case, use jest.mock() in that file).
 *
 * ---------------------------------------------------------------------------
 * PATTERN
 * ---------------------------------------------------------------------------
 * All mocks follow the same pattern:
 * - Functional component returning minimal semantic HTML
 * - data-testid attributes on key wrappers for easy querying
 * - Props passthrough where tests commonly assert on them
 */

import React from "react";

/* ── Types ────────────────────────────────────────────────────────────────── */

interface BaseProps {
  readonly children?: React.ReactNode;
  readonly className?: string;
}

interface ClickableProps extends BaseProps {
  readonly onClick?: () => void;
  readonly disabled?: boolean;
}

interface OpenableProps extends BaseProps {
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

/* ── Alert Dialog ─────────────────────────────────────────────────────────── */

export const alertDialogMock = {
  AlertDialog: ({ children }: BaseProps) => (
    <div data-testid="alert-dialog">{children}</div>
  ),
  AlertDialogAction: ({ children, onClick }: ClickableProps) => (
    <button onClick={onClick}>{children}</button>
  ),
  AlertDialogCancel: ({ children }: BaseProps) => <button>{children}</button>,
  AlertDialogContent: ({ children }: BaseProps) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: BaseProps) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: BaseProps) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: BaseProps) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: BaseProps) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Avatar ───────────────────────────────────────────────────────────────── */

export const avatarMock = {
  Avatar: ({ children, className }: BaseProps) => (
    <div data-testid="avatar" className={className}>{children}</div>
  ),
  AvatarFallback: ({ children }: BaseProps) => <span>{children}</span>,
  AvatarImage: ({ src, alt }: { readonly src?: string; readonly alt?: string }) => (
    <img src={src} alt={alt} data-testid="avatar-image" />
  ),
};

/* ── Badge ────────────────────────────────────────────────────────────────── */

export const badgeMock = {
  Badge: ({ children, className, ...props }: BaseProps & Record<string, unknown>) => (
    <span data-testid="badge" className={className} {...props}>{children}</span>
  ),
};

/* ── Button ───────────────────────────────────────────────────────────────── */

interface ButtonMockProps extends ClickableProps {
  readonly variant?: string;
  readonly size?: string;
  readonly title?: string;
  readonly type?: "button" | "submit" | "reset";
  readonly asChild?: boolean;
}

export const buttonMock = {
  Button: ({ children, onClick, disabled, variant, title, type, ...props }: ButtonMockProps) => (
    <button
      onClick={onClick}
      disabled={disabled}
      data-variant={variant}
      title={title}
      type={type}
      {...props}
    >
      {children}
    </button>
  ),
};

/* ── Calendar ─────────────────────────────────────────────────────────────── */

interface CalendarMockProps {
  readonly selected?: Date;
  readonly onSelect?: (date: Date) => void;
  readonly mode?: string;
}

export const calendarMock = {
  Calendar: ({ selected, onSelect }: CalendarMockProps) => (
    <div data-testid="calendar" data-selected={selected?.toISOString()}>
      <button onClick={() => onSelect?.(new Date("2026-03-01"))}>Pick date</button>
    </div>
  ),
};

/* ── Card ─────────────────────────────────────────────────────────────────── */

export const cardMock = {
  Card: ({ children, className, ...props }: BaseProps & Record<string, unknown>) => (
    <div data-testid="card" className={className} {...props}>{children}</div>
  ),
  CardAction: ({ children }: BaseProps) => <div>{children}</div>,
  CardContent: ({ children, className }: BaseProps) => (
    <div className={className}>{children}</div>
  ),
  CardDescription: ({ children }: BaseProps) => <p>{children}</p>,
  CardFooter: ({ children }: BaseProps) => <div>{children}</div>,
  CardHeader: ({ children }: BaseProps) => <div>{children}</div>,
  CardTitle: ({ children }: BaseProps) => <h3>{children}</h3>,
};

/* ── Checkbox ─────────────────────────────────────────────────────────────── */

interface CheckboxMockProps {
  readonly checked?: boolean;
  readonly onCheckedChange?: (checked: boolean) => void;
  readonly id?: string;
  readonly disabled?: boolean;
}

export const checkboxMock = {
  Checkbox: ({ checked, onCheckedChange, id, disabled }: CheckboxMockProps) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      id={id}
      disabled={disabled}
      data-testid="checkbox"
    />
  ),
};

/* ── Collapsible ──────────────────────────────────────────────────────────── */

export const collapsibleMock = {
  Collapsible: ({ children, open }: OpenableProps) => (
    <div data-testid="collapsible" data-open={open}>{children}</div>
  ),
  CollapsibleContent: ({ children }: BaseProps) => <div>{children}</div>,
  CollapsibleTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Command ──────────────────────────────────────────────────────────────── */

interface CommandInputProps {
  readonly placeholder?: string;
  readonly value?: string;
  readonly onValueChange?: (value: string) => void;
}

export const commandMock = {
  Command: ({ children }: BaseProps) => <div data-testid="command">{children}</div>,
  CommandEmpty: ({ children }: BaseProps) => <div>{children}</div>,
  CommandGroup: ({ children }: BaseProps) => <div>{children}</div>,
  CommandInput: ({ placeholder, value, onValueChange }: CommandInputProps) => (
    <input
      placeholder={placeholder}
      value={value}
      onChange={(e) => onValueChange?.(e.target.value)}
      data-testid="command-input"
    />
  ),
  CommandItem: ({ children, onSelect, value }: BaseProps & { readonly onSelect?: () => void; readonly value?: string }) => (
    <div data-testid="command-item" data-value={value} onClick={onSelect}>
      {children}
    </div>
  ),
  CommandList: ({ children }: BaseProps) => <div>{children}</div>,
  CommandSeparator: () => <hr />,
};

/* ── Dialog ───────────────────────────────────────────────────────────────── */

/**
 * Dialog mock that mirrors real Radix behavior:
 * - Dialog wrapper always renders (provides context)
 * - DialogTrigger always renders (visible UI element)
 * - DialogContent only renders when open !== false (modal body)
 */
const DialogContext = React.createContext<{ open: boolean }>({ open: true });

export const dialogMock = {
  Dialog: ({ children, open }: OpenableProps) => (
    <DialogContext.Provider value={{ open: open !== false }}>
      <div data-testid="dialog" data-open={open}>
        {children}
      </div>
    </DialogContext.Provider>
  ),
  DialogClose: ({ children }: BaseProps) => <div>{children}</div>,
  DialogContent: ({ children }: BaseProps) => {
    const { open } = React.useContext(DialogContext);
    return open ? <div>{children}</div> : null;
  },
  DialogDescription: ({ children }: BaseProps) => <p>{children}</p>,
  DialogFooter: ({ children }: BaseProps) => <div>{children}</div>,
  DialogHeader: ({ children }: BaseProps) => <div>{children}</div>,
  DialogTitle: ({ children }: BaseProps) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Drawer ───────────────────────────────────────────────────────────────── */

export const drawerMock = {
  Drawer: ({ children }: BaseProps) => <div data-testid="drawer">{children}</div>,
  DrawerContent: ({ children }: BaseProps) => <div>{children}</div>,
  DrawerDescription: ({ children }: BaseProps) => <p>{children}</p>,
  DrawerHeader: ({ children }: BaseProps) => <div>{children}</div>,
  DrawerTitle: ({ children }: BaseProps) => <h2>{children}</h2>,
  DrawerTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Dropdown Menu ────────────────────────────────────────────────────────── */

interface DropdownItemProps extends ClickableProps {
  readonly role?: string;
}

export const dropdownMenuMock = {
  DropdownMenu: ({ children }: BaseProps) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuContent: ({ children }: BaseProps) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: DropdownItemProps) => (
    <div role="menuitem" onClick={onClick}>{children}</div>
  ),
  DropdownMenuLabel: ({ children }: BaseProps) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Input ────────────────────────────────────────────────────────────────── */

interface InputMockProps {
  readonly type?: string;
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  readonly placeholder?: string;
  readonly name?: string;
  readonly id?: string;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly className?: string;
  readonly readOnly?: boolean;
  readonly autoComplete?: string;
}

export const inputMock = {
  Input: React.forwardRef<HTMLInputElement, InputMockProps>((props, ref) => (
    <input ref={ref} {...props} />
  )),
};

/* ── Label ────────────────────────────────────────────────────────────────── */

interface LabelMockProps extends BaseProps {
  readonly htmlFor?: string;
}

export const labelMock = {
  Label: ({ children, htmlFor, ...props }: LabelMockProps) => (
    <label htmlFor={htmlFor} {...props}>{children}</label>
  ),
};

/* ── Popover ──────────────────────────────────────────────────────────────── */

export const popoverMock = {
  Popover: ({ children }: BaseProps) => <div data-testid="popover">{children}</div>,
  PopoverContent: ({ children }: BaseProps) => <div>{children}</div>,
  PopoverTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Progress ─────────────────────────────────────────────────────────────── */

interface ProgressMockProps {
  readonly value?: number;
  readonly className?: string;
}

export const progressMock = {
  Progress: ({ value, className }: ProgressMockProps) => (
    <div data-testid="progress" data-value={value} className={className} />
  ),
};

/* ── Select ───────────────────────────────────────────────────────────────── */

interface SelectMockProps extends BaseProps {
  readonly value?: string;
  readonly onValueChange?: (value: string) => void;
  readonly defaultValue?: string;
}

interface SelectItemMockProps extends BaseProps {
  readonly value: string;
}

export const selectMock = {
  Select: ({ children, onValueChange, value }: SelectMockProps) => (
    <div data-testid="select" data-value={value} onClick={() => onValueChange?.("")}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: BaseProps) => <div>{children}</div>,
  SelectItem: ({ children, value }: SelectItemMockProps) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: ({ children }: BaseProps) => <div>{children}</div>,
  SelectValue: ({ placeholder }: { readonly placeholder?: string }) => (
    <span>{placeholder}</span>
  ),
};

/* ── Separator ────────────────────────────────────────────────────────────── */

export const separatorMock = {
  Separator: ({ className }: { readonly className?: string }) => (
    <hr className={className} />
  ),
};

/* ── Sheet ────────────────────────────────────────────────────────────────── */

export const sheetMock = {
  Sheet: ({ children }: BaseProps) => <div data-testid="sheet">{children}</div>,
  SheetContent: ({ children }: BaseProps) => <div>{children}</div>,
  SheetDescription: ({ children }: BaseProps) => <p>{children}</p>,
  SheetHeader: ({ children }: BaseProps) => <div>{children}</div>,
  SheetTitle: ({ children }: BaseProps) => <h2>{children}</h2>,
  SheetTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};

/* ── Skeleton ─────────────────────────────────────────────────────────────── */

export const skeletonMock = {
  Skeleton: ({ className }: { readonly className?: string }) => (
    <div data-testid="skeleton" className={className} />
  ),
};

/* ── Slider ───────────────────────────────────────────────────────────────── */

interface SliderMockProps {
  readonly value?: number[];
  readonly onValueChange?: (value: number[]) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
}

export const sliderMock = {
  Slider: ({ value, onValueChange, min, max }: SliderMockProps) => (
    <input
      type="range"
      data-testid="slider"
      value={value?.[0] ?? 0}
      min={min}
      max={max}
      onChange={(e) => onValueChange?.([Number(e.target.value)])}
    />
  ),
};

/* ── Switch ───────────────────────────────────────────────────────────────── */

interface SwitchMockProps {
  readonly checked?: boolean;
  readonly onCheckedChange?: (checked: boolean) => void;
  readonly id?: string;
  readonly disabled?: boolean;
}

export const switchMock = {
  Switch: ({ checked, onCheckedChange, id, disabled }: SwitchMockProps) => (
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      id={id}
      disabled={disabled}
    />
  ),
};

/* ── Table ────────────────────────────────────────────────────────────────── */

export const tableMock = {
  Table: ({ children }: BaseProps) => <table>{children}</table>,
  TableBody: ({ children }: BaseProps) => <tbody>{children}</tbody>,
  TableCell: ({ children, className }: BaseProps) => (
    <td className={className}>{children}</td>
  ),
  TableHead: ({ children }: BaseProps) => <th>{children}</th>,
  TableHeader: ({ children }: BaseProps) => <thead>{children}</thead>,
  TableRow: ({ children, className, ...props }: BaseProps & Record<string, unknown>) => (
    <tr className={className} {...props}>{children}</tr>
  ),
};

/* ── Tabs ─────────────────────────────────────────────────────────────────── */

interface TabsMockProps extends BaseProps {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
}

interface TabsTriggerMockProps extends BaseProps {
  readonly value: string;
}

interface TabsContentMockProps extends BaseProps {
  readonly value: string;
}

export const tabsMock = {
  Tabs: ({ children, defaultValue, value }: TabsMockProps) => (
    <div data-testid="tabs" data-value={value ?? defaultValue}>{children}</div>
  ),
  TabsContent: ({ children, value }: TabsContentMockProps) => (
    <div data-testid="tabs-content" data-value={value}>{children}</div>
  ),
  TabsList: ({ children }: BaseProps) => <div>{children}</div>,
  TabsTrigger: ({ children, value }: TabsTriggerMockProps) => (
    <button data-value={value}>{children}</button>
  ),
};

/* ── Textarea ─────────────────────────────────────────────────────────────── */

interface TextareaMockProps {
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  readonly placeholder?: string;
  readonly name?: string;
  readonly id?: string;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly rows?: number;
}

export const textareaMock = {
  Textarea: (props: TextareaMockProps) => <textarea {...props} />,
};

/* ── Tooltip ──────────────────────────────────────────────────────────────── */

export const tooltipMock = {
  Tooltip: ({ children }: BaseProps) => <div>{children}</div>,
  TooltipContent: ({ children }: BaseProps) => <div>{children}</div>,
  TooltipProvider: ({ children }: BaseProps) => <div>{children}</div>,
  TooltipTrigger: ({ children }: BaseProps) => <div>{children}</div>,
};
