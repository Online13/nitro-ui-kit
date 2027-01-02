import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation';
import { AccordionScreen } from '../screens/AccordionScreen';
import { AppBarScreen } from '../screens/AppBarScreen';
import { AvatarScreen } from '../screens/AvatarScreen';
import { BaseTextScreen } from '../screens/BaseTextScreen';
import { BottomSheetScreen } from '../screens/BottomSheetScreen';
import { ButtonScreen } from '../screens/ButtonScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { CardScreen } from '../screens/CardScreen';
import { CheckboxScreen } from '../screens/CheckboxScreen';
import { ChipGroupScreen } from '../screens/ChipGroupScreen';
import { ChipScreen } from '../screens/ChipScreen';
import { ContextMenuScreen } from '../screens/ContextMenuScreen';
import { DialogScreen } from '../screens/DialogScreen';
import { DividerScreen } from '../screens/DividerScreen';
import { FabGroupScreen } from '../screens/FabGroupScreen';
import { FabScreen } from '../screens/FabScreen';
import { FieldScreen } from '../screens/FieldScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { IconButtonScreen } from '../screens/IconButtonScreen';
import { IconScreen } from '../screens/IconScreen';
import { InputScreen } from '../screens/InputScreen';
import { ItemScreen } from '../screens/ItemScreen';
import { LayerScreen } from '../screens/LayerScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { PressableScreen } from '../screens/PressableScreen';
import { RadioScreen } from '../screens/RadioScreen';
import { SectionHeaderScreen } from '../screens/SectionHeaderScreen';
import { SegmentedControlScreen } from '../screens/SegmentedControlScreen';
import { SelectScreen } from '../screens/SelectScreen';
import { SkeletonScreen } from '../screens/SkeletonScreen';
import { SliderScreen } from '../screens/SliderScreen';
import { RangeSliderScreen } from '../screens/RangeSliderScreen';
import { SnackbarScreen } from '../screens/SnackbarScreen';
import { SnackbarTabsScreen } from '../screens/SnackbarTabsScreen';
import { SpinnerScreen } from '../screens/SpinnerScreen';
import { StateViewScreen } from '../screens/StateViewScreen';
import { SwitchScreen } from '../screens/SwitchScreen';
import { TabsScreen } from '../screens/TabsScreen';
import { TextareaScreen } from '../screens/TextareaScreen';
import { TextScreen } from '../screens/TextScreen';
import { TitleScreen } from '../screens/TitleScreen';
import { ToastScreen } from '../screens/ToastScreen';
import type { RootRoutes } from './types';
import { routes } from './route-names';

const Stack = createStackNavigator<RootRoutes>();

/** Root stack: Home, then one screen per component, pushed above it. */
export function Routes() {
  return (
    <NavigationContainer>
      {/* Each screen draws its own header. */}
      <Stack.Navigator
        initialRouteName={routes.HOME}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name={routes.HOME} component={HomeScreen} />
        {/* Core */}
        <Stack.Screen name={routes.PRESSABLE} component={PressableScreen} />
        <Stack.Screen name={routes.BASE_TEXT} component={BaseTextScreen} />
        <Stack.Screen name={routes.LAYER} component={LayerScreen} />
        {/* Typography */}
        <Stack.Screen name={routes.TITLE} component={TitleScreen} />
        <Stack.Screen name={routes.TEXT} component={TextScreen} />
        {/* Actions */}
        <Stack.Screen name={routes.BUTTON} component={ButtonScreen} />
        <Stack.Screen name={routes.ICON_BUTTON} component={IconButtonScreen} />
        <Stack.Screen name={routes.FAB} component={FabScreen} />
        <Stack.Screen name={routes.FAB_GROUP} component={FabGroupScreen} />
        <Stack.Screen name={routes.CHIP} component={ChipScreen} />
        {/* Forms */}
        <Stack.Screen name={routes.INPUT} component={InputScreen} />
        <Stack.Screen name={routes.TEXTAREA} component={TextareaScreen} />
        <Stack.Screen name={routes.CHIP_GROUP} component={ChipGroupScreen} />
        <Stack.Screen
          name={routes.SEGMENTED_CONTROL}
          component={SegmentedControlScreen}
        />
        <Stack.Screen name={routes.FIELD} component={FieldScreen} />
        <Stack.Screen name={routes.SWITCH} component={SwitchScreen} />
        <Stack.Screen name={routes.CHECKBOX} component={CheckboxScreen} />
        <Stack.Screen name={routes.RADIO} component={RadioScreen} />
        <Stack.Screen name={routes.SELECT} component={SelectScreen} />
        <Stack.Screen name={routes.SLIDER} component={SliderScreen} />
        <Stack.Screen
          name={routes.RANGE_SLIDER}
          component={RangeSliderScreen}
        />
        <Stack.Screen name={routes.CALENDAR} component={CalendarScreen} />
        {/* Display */}
        <Stack.Screen name={routes.ICON} component={IconScreen} />
        <Stack.Screen name={routes.AVATAR} component={AvatarScreen} />
        <Stack.Screen name={routes.ITEM} component={ItemScreen} />
        <Stack.Screen name={routes.CARD} component={CardScreen} />
        {/* Layout */}
        <Stack.Screen name={routes.APP_BAR} component={AppBarScreen} />
        <Stack.Screen
          name={routes.SECTION_HEADER}
          component={SectionHeaderScreen}
        />
        <Stack.Screen name={routes.DIVIDER} component={DividerScreen} />
        <Stack.Screen name={routes.TABS} component={TabsScreen} />
        <Stack.Screen name={routes.ACCORDION} component={AccordionScreen} />
        {/* Feedback */}
        <Stack.Screen name={routes.SKELETON} component={SkeletonScreen} />
        <Stack.Screen name={routes.SPINNER} component={SpinnerScreen} />
        <Stack.Screen name={routes.STATE_VIEW} component={StateViewScreen} />
        <Stack.Screen name={routes.TOAST} component={ToastScreen} />
        <Stack.Screen name={routes.SNACKBAR} component={SnackbarScreen} />
        <Stack.Screen
          name={routes.SNACKBAR_TABS}
          component={SnackbarTabsScreen}
        />
        {/* Overlays */}
        <Stack.Screen name={routes.MENU} component={MenuScreen} />
        <Stack.Screen
          name={routes.CONTEXT_MENU}
          component={ContextMenuScreen}
        />
        <Stack.Screen name={routes.DIALOG} component={DialogScreen} />
        <Stack.Screen
          name={routes.BOTTOM_SHEET}
          component={BottomSheetScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
