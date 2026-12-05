import { useNav } from './state/nav';
import { FxLayer } from './fx';
import { Screen } from './screens/Screen';
import { DevRouter, devPageName } from './dev/DevRouter';

export function App() {
  const route = useNav((s) => s.route);
  const dev = devPageName();
  return (
    <div className="app">
      {dev ? <DevRouter name={dev} /> : <Screen route={route} />}
      <FxLayer />
    </div>
  );
}
