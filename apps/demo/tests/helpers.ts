import type { App, Screen } from 'e2e';

/** Starts the app fresh, and opens the screen of a component from its row in Home. */
export async function openScreen(app: App, screen: Screen, title: string) {
  await app.open();
  const row = screen.getByText(title);
  await screen.scrollUntilVisible(row);
  await row.tap();
}
