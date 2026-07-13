// App shell — Fluent UI v9. This holds the app's SINGLE source of navigation
// (a TabList) and wraps the tree in the FluentProvider + the IoC ServiceProvider.
//
// TO ADD A FEATURE: register its service in `services/registry`, then add ONE
// `<Tab>` here pointing at the new screen and render it in the body switch below.
// Every feature MUST be reachable from THIS TabList — do NOT stand up a second
// shell, a parallel nav, or a separate app. A screen that isn't wired in here is
// unreachable and counts as an incomplete change.
import * as React from 'react';
import {
  FluentProvider,
  webLightTheme,
  TabList,
  Tab,
  makeStyles,
  tokens,
  type SelectTabData,
  type SelectTabEvent,
} from '@fluentui/react-components';
import { ServiceProvider } from './services/registry';
import { TimesheetGrid } from './features/timesheet/TimesheetGrid';

const useStyles = makeStyles({
  root: { display: 'flex', flexDirection: 'column', height: '100vh' },
  nav: {
    padding: tokens.spacingHorizontalM,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  body: { flex: 1, overflowY: 'auto' },
});

// The set of navigable screens. Extend this union when you add a feature.
type Screen = 'timesheet';

export function App() {
  const styles = useStyles();
  const [screen, setScreen] = React.useState<Screen>('timesheet');
  const onTabSelect = (_: SelectTabEvent, data: SelectTabData) =>
    setScreen(data.value as Screen);

  return (
    <FluentProvider theme={webLightTheme}>
      <ServiceProvider>
        <div className={styles.root}>
          <nav className={styles.nav}>
            <TabList selectedValue={screen} onTabSelect={onTabSelect}>
              <Tab value="timesheet">Timesheet</Tab>
            </TabList>
          </nav>
          <main className={styles.body}>
            {screen === 'timesheet' && <TimesheetGrid timesheetId="ts-1" />}
          </main>
        </div>
      </ServiceProvider>
    </FluentProvider>
  );
}
