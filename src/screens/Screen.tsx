import { Suspense } from 'react';
import type { Route } from '../state/nav';
import { modeScreens } from '../modes/registry';
import { LeafWipe } from '../fx';
import { TitleScreen } from './TitleScreen';
import { MapScreen } from './MapScreen';
import { RewardScreen } from './RewardScreen';
import { StickerBookScreen } from './StickerBookScreen';
import { SettingsScreen } from './SettingsScreen';

export function routeKey(route: Route): string {
  if (route.name === 'play') return `play:${route.mode}:${route.level}`;
  if (route.name === 'reward') return `reward:${route.result.mode}:${route.result.level}`;
  return route.name;
}

function RouteView({ route, onAudioUnlocked }: { route: Route; onAudioUnlocked?: () => void }) {
  switch (route.name) {
    case 'title':
      return <TitleScreen onUnlocked={onAudioUnlocked} />;
    case 'map':
      return <MapScreen />;
    case 'stickers':
      return <StickerBookScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'reward':
      return <RewardScreen result={route.result} />;
    case 'play': {
      const Mode = modeScreens[route.mode];
      return (
        <Suspense fallback={<div style={{ position: 'absolute', inset: 0, background: 'var(--ground)' }} />}>
          <Mode level={route.level} />
        </Suspense>
      );
    }
  }
}

export function Screen({ route, onAudioUnlocked }: { route: Route; onAudioUnlocked?: () => void }) {
  const key = routeKey(route);
  return (
    <LeafWipe routeKey={key}>
      <RouteView key={key} route={route} onAudioUnlocked={onAudioUnlocked} />
    </LeafWipe>
  );
}
