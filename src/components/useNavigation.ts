import { useEffect, useRef, useState } from 'react';

export type PreviewKind = 'next' | 'C';
export type Screen =
  | { name: 'home' }
  | { name: 'history' }
  | { name: 'session'; id: string }
  | { name: 'exercises' }
  | { name: 'settings' }
  | { name: 'exercise'; id: string }
  | { name: 'preview'; kind: PreviewKind }
  | { name: 'enter-test' }
  | { name: 'workout'; id: string };

const HOME: Screen = { name: 'home' };

/** Screens on top of the browser history, so the back button of the phone works. */
export function useNavigation(onLeaveWorkout: () => void) {
  const [screen, setScreen] = useState<Screen>(HOME);
  const current = useRef<Screen>(HOME);
  const leaving = useRef(false);
  const askRef = useRef(onLeaveWorkout);
  askRef.current = onLeaveWorkout;

  const [nav] = useState(() => {
    const show = (next: Screen) => {
      current.current = next;
      setScreen(next);
      window.scrollTo(0, 0);
    };
    return {
      show,
      go(next: Screen) {
        history.pushState({ screen: next }, '');
        show(next);
      },
      replace(next: Screen) {
        history.replaceState({ screen: next }, '');
        show(next);
      },
      back() {
        leaving.current = true;
        history.back();
      },
    };
  });

  useEffect(() => {
    // After a reload the app always starts at home and offers to continue from there.
    history.replaceState({ screen: HOME }, '');
    const onPop = (event: PopStateEvent) => {
      if (current.current.name === 'workout' && !leaving.current) {
        history.pushState({ screen: current.current }, '');
        askRef.current();
        return;
      }
      leaving.current = false;
      nav.show((event.state as { screen?: Screen } | null)?.screen ?? HOME);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [nav]);

  return { screen, ...nav };
}
