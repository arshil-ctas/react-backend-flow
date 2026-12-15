'use client';

import type { CSSProperties } from 'react';
import { ViewportPortal } from '@xyflow/react';

export type HelperLineState = {
  horizontal: number | null;
  vertical: number | null;
};

const LINE: CSSProperties = {
  position: 'absolute',
  background: '#f472b6',
  opacity: 0.85,
  pointerEvents: 'none',
  zIndex: 1000,
};

/**
 * Pink alignment guides (same neat look as equal-column layout snaps).
 * Rendered in flow coordinates via ViewportPortal.
 */
export function HelperLines({ horizontal, vertical }: HelperLineState) {
  if (horizontal == null && vertical == null) return null;

  return (
    <ViewportPortal>
      {horizontal != null && (
        <div
          style={{
            ...LINE,
            width: '20000px',
            height: 1,
            left: -10000,
            top: horizontal,
            boxShadow: '0 0 0 0.5px rgba(244,114,182,0.35)',
          }}
        />
      )}
      {vertical != null && (
        <div
          style={{
            ...LINE,
            width: 1,
            height: '20000px',
            top: -10000,
            left: vertical,
            boxShadow: '0 0 0 0.5px rgba(244,114,182,0.35)',
          }}
        />
      )}
    </ViewportPortal>
  );
}

const SNAP = 6;

/** Compute snap + which guide lines to show while a node is dragged. */
export function getHelperLines(
  dragging: { id: string; position: { x: number; y: number }; measured?: { width?: number; height?: number }; width?: number; height?: number },
  nodes: Array<{ id: string; position: { x: number; y: number }; measured?: { width?: number; height?: number }; width?: number; height?: number }>
): HelperLineState & { snapPosition: { x: number; y: number } } {
  const dw = dragging.measured?.width ?? dragging.width ?? 280;
  const dh = dragging.measured?.height ?? dragging.height ?? 160;
  let x = dragging.position.x;
  let y = dragging.position.y;
  let vertical: number | null = null;
  let horizontal: number | null = null;
  let bestXD = SNAP + 1;
  let bestYD = SNAP + 1;

  for (const n of nodes) {
    if (n.id === dragging.id) continue;
    const w = n.measured?.width ?? n.width ?? 280;
    const h = n.measured?.height ?? n.height ?? 160;

    const pairsX: Array<[number, number]> = [
      [dragging.position.x, n.position.x],
      [dragging.position.x + dw / 2, n.position.x + w / 2],
      [dragging.position.x + dw, n.position.x + w],
      [dragging.position.x, n.position.x + w],
      [dragging.position.x + dw, n.position.x],
    ];
    for (const [a, b] of pairsX) {
      const d = Math.abs(a - b);
      if (d < bestXD) {
        bestXD = d;
        x = dragging.position.x - (a - b);
        vertical = b;
      }
    }

    const pairsY: Array<[number, number]> = [
      [dragging.position.y, n.position.y],
      [dragging.position.y + dh / 2, n.position.y + h / 2],
      [dragging.position.y + dh, n.position.y + h],
      [dragging.position.y, n.position.y + h],
      [dragging.position.y + dh, n.position.y],
    ];
    for (const [a, b] of pairsY) {
      const d = Math.abs(a - b);
      if (d < bestYD) {
        bestYD = d;
        y = dragging.position.y - (a - b);
        horizontal = b;
      }
    }
  }

  return {
    horizontal: bestYD <= SNAP ? horizontal : null,
    vertical: bestXD <= SNAP ? vertical : null,
    snapPosition: {
      x: bestXD <= SNAP ? x : dragging.position.x,
      y: bestYD <= SNAP ? y : dragging.position.y,
    },
  };
}
