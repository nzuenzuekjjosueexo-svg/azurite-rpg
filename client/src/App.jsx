import { useEffect } from 'react';
import { useGame } from './store/useGame';
import HeaderBar from './components/HeaderBar';
import { Panel, Spinner } from './components/ui';

import TitleScreen from './screens/TitleScreen';
import CreationScreen from './screens/CreationScreen';
import TownScreen from './screens/TownScreen';
import MapScreen from './screens/MapScreen';
import StoryScreen from './screens/StoryScreen';
import BattleScreen from './screens/BattleScreen';
import InventoryScreen from './screens/InventoryScreen';
import SkillsScreen from './screens/SkillsScreen';
import ShopScreen from './screens/ShopScreen';
import SavesScreen from './screens/SavesScreen';

const SCREENS = {
  title: TitleScreen,
  creation: CreationScreen,
  town: TownScreen,
  map: MapScreen,
  story: StoryScreen,
  battle: BattleScreen,
  inventory: InventoryScreen,
  skills: SkillsScreen,
  shop: ShopScreen,
  saves: SavesScreen,
};

export default function App() {
  const booting = useGame((s) => s.booting);
  const fatalError = useGame((s) => s.fatalError);
  const screen = useGame((s) => s.screen);
  const character = useGame((s) => s.character);
  const bootstrap = useGame((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  if (booting) {
    return (
      <div className="min-h-screen grid place-items-center relative z-10">
        <div className="text-center">
          <div className="text-6xl mb-5 animate-float" aria-hidden="true">💠</div>
          <Spinner label="Connexion au Relais…" />
        </div>
      </div>
    );
  }

  if (fatalError) {
    return (
      <div className="min-h-screen grid place-items-center p-6 relative z-10">
        <Panel className="p-8 max-w-lg text-center border-rose-500/30">
          <div className="text-5xl mb-4" aria-hidden="true">🕳️</div>
          <h1 className="text-xl font-display text-rose-200 mb-3">Le Relais ne répond pas</h1>
          <p className="text-slate-400 leading-relaxed">{fatalError}</p>
          <pre className="mt-5 text-left text-xs bg-black/50 border border-white/10 rounded-lg p-3 overflow-x-auto text-slate-400">
{`cd server
npm install
npm run db:reset
npm start`}
          </pre>
          <button type="button" className="btn-primary mt-5" onClick={() => window.location.reload()}>
            Réessayer
          </button>
        </Panel>
      </div>
    );
  }

  const Screen = SCREENS[screen] ?? TownScreen;
  const chromeless = screen === 'title' || screen === 'creation' || !character;

  return (
    <div className="min-h-screen relative z-10 flex flex-col">
      {!chromeless && <HeaderBar />}
      <main className="flex-1">
        <Screen />
      </main>
      {!chromeless && (
        <footer className="border-t border-white/5 py-4 text-center text-[11px] text-slate-600">
          AZURITE — moteur de combat autoritaire côté serveur · React + Express + SQLite
        </footer>
      )}
      <ToastStack />
    </div>
  );
}

function ToastStack() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  const tones = {
    info: 'border-white/15 bg-void-800/95',
    success: 'border-emerald-500/40 bg-emerald-950/90',
    error: 'border-rose-500/40 bg-rose-950/90',
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] space-y-2 w-[min(22rem,calc(100vw-2rem))]">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          onClick={() => dismiss(toast.id)}
          className={`w-full text-left rounded-xl border px-4 py-3 text-sm backdrop-blur-md
                      shadow-lg animate-slide-up ${tones[toast.tone] ?? tones.info}`}
        >
          {toast.message}
        </button>
      ))}
    </div>
  );
}
