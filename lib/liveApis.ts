import type { Edge, Node } from '@xyflow/react';
import { MarkerType } from '@xyflow/react';

export type ApiFlowGraph = {
  id: string;
  name: string;
  description: string;
  icon: string;
  tags: string[];
  generatedAt: string;
  endpointCount: number;
  modelCount: number;
  nodeCount: number;
  edgeCount: number;
  nodes: Node[];
  edges: Array<Omit<Edge, 'markerEnd'> & { markerEnd?: Edge['markerEnd'] }>;
};

export function enhanceApiEdges(edges: ApiFlowGraph['edges']): Edge[] {
  return edges.map((e) => {
    const stroke = (e.style as { stroke?: string } | undefined)?.stroke ?? '#38bdf8';
    // Prefer Model.method labels from the AST payload
    const assignment = (e as any).data?.assignment as string | undefined;
    return {
      ...e,
      type: 'smoothstep',
      animated: false,
      label: assignment || e.label,
      pathOptions: { borderRadius: 0, offset: 28, ...(e as any).pathOptions },
      markerEnd: { type: MarkerType.ArrowClosed, color: stroke },
      style: {
        stroke,
        strokeWidth: 1.6,
        opacity: 0.85,
        ...(e.style as object | undefined),
      },
      labelStyle: {
        fill: stroke,
        fontSize: 10,
        fontWeight: 600,
        ...(e.labelStyle as object | undefined),
      },
    };
  });
}

export async function fetchLiveApis(opts?: {
  scope?: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<ApiFlowGraph> {
  const params = new URLSearchParams();
  params.set('scope', opts?.scope ?? 'admin');
  if (opts?.limit) params.set('limit', String(opts.limit));
  params.set('_ts', String(Date.now()));

  const res = await fetch(`/api/api-flow?${params}`, {
    method: 'GET',
    cache: 'no-store',
    signal: opts?.signal,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || `API flow failed (${res.status})`);
  }
  const graph = (json.data ?? json) as ApiFlowGraph;
  if (!graph?.nodes) throw new Error('API flow response missing nodes');
  return {
    ...graph,
    edges: enhanceApiEdges(graph.edges),
  };
}
