// Route → screen switch. Owned by the Shell agent (adds leaf-wipe transition).
import type { Route } from '../state/nav';
import { modeScreens } from '../modes/registry';

export function Screen({ route }: { route: Route }) {
  if (route.name === 'play') {
    const Mode = modeScreens[route.mode];
    return <Mode level={route.level} />;
  }
  return <div style={{ padding: 24 }}>Screen: {route.name}</div>;
}
