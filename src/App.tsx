import { useEffect, useState } from 'react';
import { audio, type MusicTrack } from './audio';
import { FxLayer, ReduceMotionSync } from './fx';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { Screen } from './screens/Screen';
import { DevRouter, devPageName } from './dev/DevRouter';
import { useNav, type Route } from './state/nav';
import { useGameStore } from './state/store';
import { setLang } from './i18n';
import './screens/screens.css';

function musicFor(route: Route, unlocked: boolean): MusicTrack | null {
  switch (route.name) {
    case 'title':
      return unlocked ? 'map' : null;
    case 'play':
      return 'games';
    case 'reward':
      return 'party';
    default:
      return 'map';
  }
}

export function App() {
  const route = useNav((s) => s.route);
  const sound = useGameStore((s) => s.settings.sound);
  const music = useGameStore((s) => s.settings.music);
  const haptics = useGameStore((s) => s.settings.haptics);
  const lang = useGameStore((s) => s.settings.lang);
  // Set during render, not in an effect: children call t() in this same render pass.
  setLang(lang);
  const [unlocked, setUnlocked] = useState(() => audio.isUnlocked());
  const dev = devPageName();

  useEffect(() => {
    audio.applySettings({ sound, music, haptics });
  }, [sound, music, haptics]);

  const track = dev ? null : musicFor(route, unlocked);
  useEffect(() => {
    audio.music(track);
  }, [track]);

  // Deep links can land past the title: any first tap unlocks audio (synchronously, inside the gesture).
  useEffect(() => {
    if (unlocked) return;
    const onGesture = () => {
      if (audio.isUnlocked()) return setUnlocked(true);
      void audio.unlock().then(() => setUnlocked(audio.isUnlocked()));
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    return () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
    };
  }, [unlocked]);

  return (
    <div className="app">
      <ReduceMotionSync />
      {dev ? <DevRouter name={dev} /> : <Screen route={route} onAudioUnlocked={() => setUnlocked(audio.isUnlocked())} />}
      {!dev && <UpdatePrompt />}
      <FxLayer />
    </div>
  );
}
