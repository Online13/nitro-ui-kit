import { registerApp } from 'nitro-ui-renderer';
import { App } from './App';
import { favoritesStore } from './services/favorites/favorites-store';

// Storage reads synchronously: the favorites are in memory before the first render.
favoritesStore.load();

registerApp(App);
