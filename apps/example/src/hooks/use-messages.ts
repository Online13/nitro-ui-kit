import { useSyncExternalStore } from 'react';

/** One message of a `MessageStore`. */
export interface Message<T> {
  id: number;
  /** What was given to `show()`. */
  data: T;
  /** `false` once it is closed. It stays in the list until `remove()`, for its exit animation. */
  isOpen: boolean;
}

/**
 * A list of messages to show above the app. It is created outside React, so any code can add one:
 * a component, a function that calls the network.
 */
export interface MessageStore<T> {
  /** Adds an open message at the end of the list, and returns its `id`. */
  show: (data: T) => number;
  /** Marks a message as closed. Nothing happens when it is closed or removed already. */
  close: (id: number) => void;
  /** Takes a message out of the list, once its exit animation is over. */
  remove: (id: number) => void;
  /** Calls `listener` on each change. Returns the function that stops it. */
  subscribe: (listener: () => void) => () => void;
  /** The current list, the oldest message first. A change makes a new list. */
  getMessages: () => readonly Message<T>[];
}

/**
 * Creates the store of a component that shows messages, such as `Toast`. It only holds the list:
 * the component draws the messages, closes them after their duration and animates them.
 */
export function createMessageStore<T>(): MessageStore<T> {
  let messages: readonly Message<T>[] = [];
  let nextId = 0;
  const listeners = new Set<() => void>();
  const change = (next: readonly Message<T>[]) => {
    messages = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    show: (data) => {
      const id = nextId++;
      change([...messages, { id, data, isOpen: true }]);
      return id;
    },
    close: (id) => {
      if (!messages.some((message) => message.id === id && message.isOpen))
        return;
      change(
        messages.map((message) =>
          message.id === id ? { ...message, isOpen: false } : message,
        ),
      );
    },
    remove: (id) => {
      if (!messages.some((message) => message.id === id)) return;
      change(messages.filter((message) => message.id !== id));
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getMessages: () => messages,
  };
}

/** The messages of a store. The component renders again when the list changes. */
export function useMessages<T>(store: MessageStore<T>): readonly Message<T>[] {
  return useSyncExternalStore(store.subscribe, store.getMessages);
}
