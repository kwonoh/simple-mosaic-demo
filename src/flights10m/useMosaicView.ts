import { useCallback, type DependencyList } from "react";

type MosaicView = { element: HTMLElement; dispose: () => void };

/**
 * vgplot and mosaic-inputs build their own DOM, so React can't render them.
 * Returns a callback ref (React 19, with cleanup) that mounts the view into a
 * div and disposes of it on unmount or when `deps` change.
 *
 * `deps` is checked by the exhaustive-deps lint rule (see .oxlintrc.json).
 */
export const useMosaicView = (create: () => MosaicView, deps: DependencyList) =>
  useCallback((host: HTMLDivElement) => {
    const { element, dispose } = create();
    host.replaceChildren(element);
    return () => {
      host.replaceChildren();
      dispose();
    };
    // Callers' deps are linted instead (additionalHooks).
    // oxlint-disable-next-line react/use-memo, react-hooks/exhaustive-deps
  }, deps);
