/**
 * Groundwork — component API, as documentation.
 * Most components are plain HTML elements styled by groundwork.css; their "props"
 * are the attributes Groundwork reads. Two are web components (gw-tabs, gw-theme-switch).
 */

/** <button>: native element. */
export interface ButtonProps {
  /** Visual role. Inside a <form>, a submit button defaults to "primary". */
  "data-variant"?: "primary" | "secondary" | "quiet" | "danger";
  type?: "submit" | "button" | "reset";
  disabled?: boolean;
  /** Keeps the button focusable while unavailable. */
  "aria-disabled"?: "true" | "false";
  /** Work in progress. */
  "aria-busy"?: "true" | "false";
  /** Required for icon-only buttons. */
  "aria-label"?: string;
  /** Invoker command, e.g. "show-modal" for a dialog. */
  command?: "show-modal" | "close" | "request-close" | "toggle-popover" | "show-popover" | "hide-popover";
  /** Id of the element the command acts on. */
  commandfor?: string;
}

/** <label> + <input|select|textarea> + optional <small> hint/error. */
export interface FormFieldProps {
  id: string;
  type?: string;
  autocomplete?: string;
  required?: boolean;
  /** Server-side error state. */
  "aria-invalid"?: "true" | "false";
  /** Id of the hint <small>. */
  "aria-describedby"?: string;
  /** Id of the error <small data-tone="danger">; linked and announced only while the field is invalid. */
  "data-error"?: string;
}

/** <header> with <nav popover> and/or <aside><nav>. */
export interface NavigationProps {
  /** On the link for the current page. */
  "aria-current"?: "page" | "step" | "location" | "true";
  /** On each <nav> when a page has more than one. */
  "aria-label"?: string;
  /** On the menu <button>, pointing at the <ul popover> id. */
  popovertarget?: string;
}

/** <gw-tabs>: web component wrapping <section> children. */
export interface TabsProps {
  /** Accessible name of the tab list. */
  label?: string;
  /** Id of an element that names the tab list. */
  labelledby?: string;
  /** Zero-based index of the selected tab; reflects. */
  selected?: number;
  /** On a <section>: tab label, if not its first heading. */
  "data-tab"?: string;
  /** Fired on change: detail { index, tab, panel }. */
  "ongw-tab-change"?: (e: CustomEvent<{ index: number; tab: HTMLButtonElement; panel: HTMLElement }>) => void;
}

/** <details name?><summary>…</summary>…</details>: native element. */
export interface DisclosureProps {
  open?: boolean;
  /** Same name on several <details> = exclusive accordion. */
  name?: string;
}

/** <dialog>: native element, opened with command="show-modal" or showModal(). */
export interface DialogProps {
  id: string;
  "aria-labelledby": string;
}

/** Any element with a notice role. */
export interface NoticeProps {
  role: "note" | "status" | "alert";
  "data-tone"?: "info" | "success" | "warning" | "danger";
}

/** <table> inside an optional <div role="region" tabindex="0">. */
export interface TableProps {
  /** On th/td: right-align numbers. */
  "data-align"?: "end";
  /** On a <tr>. */
  "aria-selected"?: "true" | "false";
}

/** <gw-theme-switch>: web component. */
export interface ThemeSwitchProps {
  /** Don't save the choice (saved by default in localStorage, key "color-scheme"). */
  "no-persist"?: boolean;
  /** Legend text, visually hidden. Default "Colour theme". */
  label?: string;
  /** Show icons only (each radio keeps an accessible name). */
  "icons-only"?: boolean;
  /** Fired on change: detail { value }. */
  "ongw-theme-change"?: (e: CustomEvent<{ value: "light" | "dark" | "system" }>) => void;
}

/* ES modules, loaded through an import map (see the README). */

/** groundwork/color-scheme */
export declare const STORAGE_KEY: "color-scheme";
export declare const systemDark: MediaQueryList | null;
export declare function getColorScheme(): "light" | "dark" | "system";
/** Updates <meta name="color-scheme">; saves the choice unless persist is false. */
export declare function setColorScheme(value: "light" | "dark" | "system", options?: { persist?: boolean }): void;

/** groundwork/header: runs for every <header> on import; call for headers added later. */
export declare function initHeader(header: HTMLElement): void;

/** groundwork/fields: runs on import; call for fields added later. */
export declare function initFields(root?: ParentNode): void;
/** Focuses and returns the first invalid control in a form. */
export declare function focusFirstInvalid(form: HTMLFormElement): Element | null;

/** groundwork/tabs */
export declare class GwTabs extends HTMLElement {
  selected: number;
  select(index: number, options?: { focus?: boolean; silent?: boolean }): void;
}

/** groundwork/theme-switch */
export declare class GwThemeSwitch extends HTMLElement {
  value: "light" | "dark" | "system";
}

/** groundwork (index): everything above, plus this frozen global for inline scripts and the console. */
export declare const Groundwork: Readonly<{
  version: string;
  GwTabs: typeof GwTabs;
  GwThemeSwitch: typeof GwThemeSwitch;
  getColorScheme: typeof getColorScheme;
  setColorScheme: typeof setColorScheme;
  initHeader: typeof initHeader;
  initFields: typeof initFields;
  focusFirstInvalid: typeof focusFirstInvalid;
  STORAGE_KEY: typeof STORAGE_KEY;
}>;
