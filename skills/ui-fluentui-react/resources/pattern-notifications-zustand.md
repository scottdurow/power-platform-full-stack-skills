# Zustand Store + Toaster Bridge

Use Zustand for global UI state (e.g., notifications) and bridge it to the Fluent `useToastController()` inside the React tree.

```tsx
// src/stores/notificationStore.ts
import { create } from "zustand";

export interface AppNotification {
  id: string;
  title: string;
  body?: string;
  intent: "success" | "error" | "warning" | "info";
}

interface NotificationState {
  queue: AppNotification[];
  enqueue: (n: Omit<AppNotification, "id">) => void;
  dequeue: () => AppNotification | undefined;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  queue: [],
  enqueue: (n) =>
    set((s) => ({
      queue: [...s.queue, { ...n, id: crypto.randomUUID() }],
    })),
  dequeue: () => {
    const [first, ...rest] = get().queue;
    set({ queue: rest });
    return first;
  },
}));
```

```tsx
// src/components/NotificationBridge.tsx — place inside FluentProvider tree
import { useEffect } from "react";
import {
  useToastController,
  Toast,
  ToastTitle,
  ToastBody,
  Toaster,
  useId,
} from "@fluentui/react-components";
import { useNotificationStore } from "../stores/notificationStore";

export const NotificationBridge: React.FC = () => {
  const toasterId = useId("toaster");
  const { dispatchToast } = useToastController(toasterId);
  const queue = useNotificationStore((s) => s.queue);
  const dequeue = useNotificationStore((s) => s.dequeue);

  useEffect(() => {
    while (queue.length > 0) {
      const n = dequeue();
      if (!n) break;
      dispatchToast(
        <Toast>
          <ToastTitle>{n.title}</ToastTitle>
          {n.body && <ToastBody>{n.body}</ToastBody>}
        </Toast>,
        { intent: n.intent, timeout: 5000 }
      );
    }
  }, [queue, dequeue, dispatchToast]);

  return <Toaster toasterId={toasterId} position="bottom-end" />;
};
```

**Usage from anywhere (including outside React):**

```tsx
useNotificationStore.getState().enqueue({
  title: "Record saved",
  intent: "success",
});
```
