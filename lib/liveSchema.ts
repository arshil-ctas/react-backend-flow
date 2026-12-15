import type { Edge } from '@xyflow/react';
import { MarkerType } from '@xyflow/react';
import type { AppNode, SavedTemplate } from '../store/editor';

export type LiveSchemaGraph = {
  id: string;
  name: string;
  description: string;
  icon: string;
  tags: string[];
  models: string[];
  nodeCount: number;
  edgeCount: number;
  generatedAt: string;
  nodes: AppNode[];
  edges: Array<Omit<Edge, 'markerEnd'> & { markerEnd?: Edge['markerEnd'] }>;
};

/** Attach xyflow markers; preserve field-level + hook sourceHandle / targetHandle. */
export function enhanceLiveEdges(edges: LiveSchemaGraph['edges']): Edge[] {
  return edges.map((e) => {
    const stroke =
      (e.style as { stroke?: string } | undefined)?.stroke ??
      (e.sourceHandle === 'flow-out' || e.data?.relationType === 'hook' ? '#f59e0b' : '#38bdf8');
    return {
      ...e,
      type: 'smoothstep',
      animated: false,
      label: undefined,
      sourceHandle: e.sourceHandle ?? undefined,
      targetHandle: e.targetHandle ?? undefined,
      pathOptions: { borderRadius: 0, offset: 28 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: stroke,
      },
      style: {
        stroke,
        strokeWidth: 1.5,
        opacity: 0.75,
        ...(e.style as object | undefined),
      },
    };
  });
}

export function toSavedTemplate(graph: LiveSchemaGraph): SavedTemplate {
  return {
    id: graph.id,
    name: graph.name,
    icon: graph.icon || '🧬',
    description: graph.description,
    nodes: graph.nodes,
    edges: enhanceLiveEdges(graph.edges),
    savedAt: Date.parse(graph.generatedAt) || Date.now(),
    isBuiltIn: true,
    tags: graph.tags,
    models: graph.models,
  };
}

/**
 * Browser → Next.js `/api/schema-flow` proxy → silkrute-be-admin.
 * Always hits the backend fresh (no cache) so model edits show up immediately.
 */
export async function fetchLiveSchema(opts?: {
  only?: string[];
  signal?: AbortSignal;
}): Promise<SavedTemplate> {
  const params = new URLSearchParams();
  if (opts?.only?.length) params.set('only', opts.only.join(','));
  params.set('_ts', String(Date.now()));

  const res = await fetch(`/api/schema-flow?${params.toString()}`, {
    method: 'GET',
    cache: 'no-store',
    signal: opts?.signal,
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || `Schema fetch failed (${res.status})`);
  }

  const graph = (json.data ?? json) as LiveSchemaGraph;
  if (!graph?.nodes) {
    throw new Error('Schema response missing nodes');
  }
  return toSavedTemplate(graph);
}
