import { useState } from 'react';
import { Platform } from 'nitro-ui-core';
import { createBottomTabNavigator, type TabBarIcon } from 'nitro-ui-navigation';
import { Button, ButtonText } from '../lib/ui/button';
import { Input } from '../lib/ui/input';
import { snackbar } from '../lib/ui/snackbar';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { svgIcons } from '../assets/icons';
import {
  TabSnackbarProvider,
  useTabSnackbar,
} from '../features/snackbars/useTabSnackbar';
import { snackbarTabs } from '../routes/route-names';
import type { SnackbarTabRoutes } from '../routes/types';

const Tab = createBottomTabNavigator<SnackbarTabRoutes>();

const tabIcons = {
  books: Platform.select<TabBarIcon, TabBarIcon>({
    ios: { sfSymbol: 'star' },
    android: svgIcons.star,
  }),
  lists: Platform.select<TabBarIcon, TabBarIcon>({
    ios: { sfSymbol: 'heart' },
    android: svgIcons.heart,
  }),
};

function BooksTab() {
  const tabSnackbar = useTabSnackbar();
  const [result, setResult] = useState('Nothing undone yet.');
  const [note, setNote] = useState('');
  const data = {
    message: 'Book removed',
    action: { label: 'Undo', onPress: () => setResult('Undone.') },
  };
  return (
    <DemoScreen
      title="Above a tab bar"
      description="The snackbar does not know the tab bar. The hook useTabSnackbar of this app measures it, and gives it as the offset."
    >
      <Preview align="center" result={result}>
        <Button onPress={() => tabSnackbar.show(data)}>
          <ButtonText>Show above the bar</ButtonText>
        </Button>
        <Button variant="contained" onPress={() => snackbar.show(data)}>
          <ButtonText>Show with no offset</ButtonText>
        </Button>
      </Preview>
      <Control label="The keyboard covers the bar: the snackbar is just above the keyboard">
        <Input placeholder="Note" value={note} onChangeText={setNote} />
      </Control>
    </DemoScreen>
  );
}

function ListsTab() {
  const tabSnackbar = useTabSnackbar();
  return (
    <DemoScreen
      title="Another tab"
      description="A snackbar stays when the user goes to another tab."
    >
      <Preview align="center">
        <Button onPress={() => tabSnackbar.show({ message: 'List created' })}>
          <ButtonText>Create a list</ButtonText>
        </Button>
      </Preview>
    </DemoScreen>
  );
}

/** Two tabs with the native bar, to check the `offset` of a snackbar. The Snackbar screen opens it. */
export function SnackbarTabsScreen() {
  return (
    <TabSnackbarProvider>
      {/* The back button of both tabs goes back to the Snackbar screen. */}
      <Tab.Navigator initialRouteName={snackbarTabs.BOOKS} backBehavior="none">
        <Tab.Screen
          name={snackbarTabs.BOOKS}
          component={BooksTab}
          options={{ title: 'Books', tabBarIcon: tabIcons.books }}
        />
        <Tab.Screen
          name={snackbarTabs.LISTS}
          component={ListsTab}
          options={{ title: 'Lists', tabBarIcon: tabIcons.lists }}
        />
      </Tab.Navigator>
    </TabSnackbarProvider>
  );
}
