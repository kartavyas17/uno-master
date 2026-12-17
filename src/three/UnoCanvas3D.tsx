import React, { useEffect, useRef } from 'react';
import { ClientGameView, UnoCard } from '../../shared/types';
import { GraphicsQuality } from '../lib/settings';
import { sfx } from '../lib/sound';
import { SeatScreenPos, UnoScene3D } from './UnoScene3D';

interface Props {
  view: ClientGameView;
  cameraPreset: 'cozy' | 'top';
  highlightPlayable: boolean;
  graphicsQuality: GraphicsQuality;
  pendingCardId: string | null;
  dealSignal: number;
  onCardClick: (card: UnoCard) => void;
  onDrawClick: () => void;
  onSeatPositions: (positions: SeatScreenPos[]) => void;
}

export const UnoCanvas3D: React.FC<Props> = ({
  view,
  cameraPreset,
  highlightPlayable,
  graphicsQuality,
  pendingCardId,
  dealSignal,
  onCardClick,
  onDrawClick,
  onSeatPositions,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<UnoScene3D | null>(null);
  const lastDealSignalRef = useRef(0);

  const callbacksRef = useRef({ onCardClick, onDrawClick, onSeatPositions });
  callbacksRef.current = { onCardClick, onDrawClick, onSeatPositions };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new UnoScene3D(
      el,
      {
        onCardClick: (c) => callbacksRef.current.onCardClick(c),
        onDrawClick: () => callbacksRef.current.onDrawClick(),
        onSeatPositions: (pos) => callbacksRef.current.onSeatPositions(pos),
      },
      graphicsQuality,
    );
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.updateGameState(view);
  }, [view]);

  useEffect(() => {
    sceneRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    sceneRef.current?.setHighlightPlayable(highlightPlayable);
  }, [highlightPlayable]);

  useEffect(() => {
    sceneRef.current?.setGraphicsQuality(graphicsQuality);
  }, [graphicsQuality]);

  useEffect(() => {
    sceneRef.current?.setPendingCardId(pendingCardId);
  }, [pendingCardId]);

  useEffect(() => {
    if (dealSignal > 0 && dealSignal !== lastDealSignalRef.current) {
      lastDealSignalRef.current = dealSignal;
      sceneRef.current?.triggerDealAnimation(view, () => sfx.dealTick());
    }
  }, [dealSignal, view]);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full select-none" />;
};
