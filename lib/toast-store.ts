/**
 * Zero-dependency external pub/sub toast store designed for `useSyncExternalStore`.
 */

export type ToastVariant = "default" | "success" | "warning" | "error" | "accent";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastCancel {
  label: string;
  onClick?: () => void;
}

export interface ToastOptions {
  id?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  dismissible?: boolean;
  action?: ToastAction;
  cancel?: ToastCancel;
  loading?: boolean;
}

export interface ToastRecord {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
  dismissible: boolean;
  action?: ToastAction;
  cancel?: ToastCancel;
  loading?: boolean;
  createdAt: number;
  remaining: number;
  pausedAt: number | null;
}

export interface ToastPromiseMessages<T> {
  loading: string;
  success: string | ((data: T) => string);
  error: string | ((err: unknown) => string);
  description?: string;
  duration?: number;
}

const DEFAULT_DURATION = 4200;
const EMPTY_TOASTS: ToastRecord[] = [];

let toasts: ToastRecord[] = [];
let idSeq = 0;
let globalPaused = false;
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function clearToastTimer(id: string) {
  const existing = timers.get(id);
  if (existing !== undefined) {
    clearTimeout(existing);
    timers.delete(id);
  }
}

function scheduleToastTimer(record: ToastRecord) {
  clearToastTimer(record.id);
  if (record.loading || record.duration <= 0 || !Number.isFinite(record.duration)) {
    return;
  }
  if (globalPaused || record.pausedAt !== null) {
    return;
  }
  const delay = Math.max(0, record.remaining);
  const timer = setTimeout(() => {
    dismissToast(record.id);
  }, delay);
  timers.set(record.id, timer);
}

function nextId(): string {
  idSeq += 1;
  return `mchrome-toast-${idSeq}`;
}

function addOrUpdateToast(title: string, options: ToastOptions = {}): string {
  const id = options.id ?? nextId();
  const now = Date.now();
  const duration =
    typeof options.duration === "number"
      ? options.duration
      : options.loading
      ? Infinity
      : DEFAULT_DURATION;

  const existingIndex = toasts.findIndex((t) => t.id === id);
  const record: ToastRecord = {
    id,
    title,
    description: options.description,
    variant: options.variant ?? "default",
    duration,
    dismissible: options.dismissible ?? true,
    action: options.action,
    cancel: options.cancel,
    loading: options.loading ?? false,
    createdAt: now,
    remaining: duration,
    pausedAt: globalPaused ? now : null,
  };

  if (existingIndex !== -1) {
    const next = [...toasts];
    next[existingIndex] = record;
    toasts = next;
  } else {
    // Newest appears at index 0 (front of stacked deck)
    toasts = [record, ...toasts];
  }

  scheduleToastTimer(record);
  emit();
  return id;
}

function dismissToast(id?: string): void {
  if (id === undefined) {
    for (const key of Array.from(timers.keys())) {
      clearToastTimer(key);
    }
    if (toasts.length === 0) return;
    toasts = [];
    emit();
    return;
  }

  clearToastTimer(id);
  if (!toasts.some((t) => t.id === id)) return;
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function pauseAllToasts(): void {
  if (globalPaused) return;
  globalPaused = true;
  const now = Date.now();

  toasts = toasts.map((record) => {
    clearToastTimer(record.id);
    if (
      record.loading ||
      record.duration <= 0 ||
      !Number.isFinite(record.duration) ||
      record.pausedAt !== null
    ) {
      return record;
    }
    const elapsed = Math.max(0, now - record.createdAt);
    const remaining = Math.max(0, record.remaining - elapsed);
    return {
      ...record,
      remaining,
      pausedAt: now,
    };
  });
  emit();
}

function resumeAllToasts(): void {
  if (!globalPaused) return;
  globalPaused = false;
  const now = Date.now();

  const updated = toasts.map((record) => {
    if (record.pausedAt === null) return record;
    const nextRecord: ToastRecord = {
      ...record,
      createdAt: now,
      pausedAt: null,
    };
    scheduleToastTimer(nextRecord);
    return nextRecord;
  });

  toasts = updated;
  emit();
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToastsSnapshot(): ToastRecord[] {
  return toasts;
}

export function getServerToastsSnapshot(): ToastRecord[] {
  return EMPTY_TOASTS;
}

export interface ToastCallable {
  (title: string, options?: ToastOptions): string;
  success: (title: string, options?: Omit<ToastOptions, "variant">) => string;
  warning: (title: string, options?: Omit<ToastOptions, "variant">) => string;
  error: (title: string, options?: Omit<ToastOptions, "variant">) => string;
  accent: (title: string, options?: Omit<ToastOptions, "variant">) => string;
  loading: (title: string, options?: Omit<ToastOptions, "loading">) => string;
  promise: <T>(
    promiseOrFn: Promise<T> | (() => Promise<T>),
    messages: ToastPromiseMessages<T>
  ) => Promise<T>;
  dismiss: (id?: string) => void;
  pauseAll: () => void;
  resumeAll: () => void;
}

function toastFn(title: string, options?: ToastOptions): string {
  return addOrUpdateToast(title, options);
}

export const toast: ToastCallable = Object.assign(toastFn, {
  success: (title: string, options?: Omit<ToastOptions, "variant">) =>
    addOrUpdateToast(title, { ...options, variant: "success" }),
  warning: (title: string, options?: Omit<ToastOptions, "variant">) =>
    addOrUpdateToast(title, { ...options, variant: "warning" }),
  error: (title: string, options?: Omit<ToastOptions, "variant">) =>
    addOrUpdateToast(title, { ...options, variant: "error" }),
  accent: (title: string, options?: Omit<ToastOptions, "variant">) =>
    addOrUpdateToast(title, { ...options, variant: "accent" }),
  loading: (title: string, options?: Omit<ToastOptions, "loading">) =>
    addOrUpdateToast(title, { ...options, loading: true, duration: Infinity }),
  promise: async <T,>(
    promiseOrFn: Promise<T> | (() => Promise<T>),
    messages: ToastPromiseMessages<T>
  ): Promise<T> => {
    const id = addOrUpdateToast(messages.loading, {
      loading: true,
      variant: "default",
      description: messages.description,
      duration: Infinity,
      dismissible: false,
    });
    try {
      const targetPromise =
        typeof promiseOrFn === "function" ? promiseOrFn() : promiseOrFn;
      const result = await targetPromise;
      const title =
        typeof messages.success === "function"
          ? messages.success(result)
          : messages.success;
      addOrUpdateToast(title, {
        id,
        variant: "success",
        loading: false,
        dismissible: true,
        duration: messages.duration ?? DEFAULT_DURATION,
      });
      return result;
    } catch (err) {
      const title =
        typeof messages.error === "function"
          ? messages.error(err)
          : messages.error;
      addOrUpdateToast(title, {
        id,
        variant: "error",
        loading: false,
        dismissible: true,
        duration: messages.duration ?? DEFAULT_DURATION,
      });
      throw err;
    }
  },
  dismiss: dismissToast,
  pauseAll: pauseAllToasts,
  resumeAll: resumeAllToasts,
});
