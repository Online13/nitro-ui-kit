import { createMessageStore } from '@kit/hooks/use-messages';
import { expect, mock, test } from 'bun:test';

test('show adds an open message at the end of the list', () => {
  const store = createMessageStore<string>();

  const first = store.show('one');
  const second = store.show('two');

  expect(store.getMessages()).toEqual([
    { id: first, data: 'one', isOpen: true },
    { id: second, data: 'two', isOpen: true },
  ]);
  expect(first).not.toBe(second);
});

test('close keeps the message in the list, for its exit animation', () => {
  const store = createMessageStore<string>();
  const first = store.show('one');
  const second = store.show('two');

  store.close(first);

  expect(store.getMessages()).toEqual([
    { id: first, data: 'one', isOpen: false },
    { id: second, data: 'two', isOpen: true },
  ]);
});

test('remove takes only that message out of the list', () => {
  const store = createMessageStore<string>();
  const first = store.show('one');
  const second = store.show('two');

  store.remove(first);

  expect(store.getMessages()).toEqual([
    { id: second, data: 'two', isOpen: true },
  ]);
});

test('the listeners are called on a change only', () => {
  const store = createMessageStore<string>();
  const listener = mock();
  store.subscribe(listener);

  const id = store.show('one');
  store.close(id);
  expect(listener).toHaveBeenCalledTimes(2);

  // Closed already, and a message that does not exist.
  store.close(id);
  store.remove(id + 1);
  expect(listener).toHaveBeenCalledTimes(2);
});

test('a listener that unsubscribes is not called any more', () => {
  const store = createMessageStore<string>();
  const listener = mock();
  const unsubscribe = store.subscribe(listener);

  unsubscribe();
  store.show('one');

  expect(listener).not.toHaveBeenCalled();
});
