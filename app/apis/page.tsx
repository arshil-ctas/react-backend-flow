'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  ReactFlowProvider,
  applyNodeChanges,
  applyEdgeChanges,
  useReactFlow,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowLeft, RefreshCw, Satellite, Layers2,
} from 'lucide-react';
import { ApiRouteNode } from '@/components/api/ApiRouteNode';
import { ApiModelNode } from '@/components/api/ApiModelNode';
import { ControlNode } from '@/components/nodes/ControlNode';
import { CrudNode } from '@/components/nodes/CrudNode';
import { fetchLiveApis } from '@/lib/liveApis';

const nodeTypes = {
  apiRouteNode: ApiRouteNode,
  apiModelNode: ApiModelNode,
  controlNode: ControlNode,
  crudNode: CrudNode,
};

const SCOPES = ['admin', 'public', 'worker', 'warehouse', 'all'] as const;

function ApiEditorInner() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [scope, setScope] = useState<(typeof SCOPES)[number]>('public');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ endpoints: number; models: number } | null>(null);
  const [query, setQuery] = useState('');
  const [matchInfo, setMatchInfo] = useState<string | null>(null);
  const { fitView, setViewport } = useReactFlow();

  const focusRoutes = useCallback((nds: Node[], routeQuery?: string) => {
    if (!nds.length) return;
    const q = (routeQuery || '').trim().toLowerCase();
    const apiNodes = nds.filter((n) => n.type === 'apiRouteNode');
    let seeds = apiNodes.slice(0, 6).map((n) => n.id);

    if (q) {
      const matched = apiNodes.filter((n) => {
        const d = n.data as { path?: string; handler?: string; method?: string };
        return (
          (d.path || '').toLowerCase().includes(q) ||
          (d.handler || '').toLowerCase().includes(q) ||
          (d.method || '').toLowerCase().includes(q) ||
          n.id.toLowerCase().includes(q)
        );
      });
      if (!matched.length) {
        setMatchInfo(`No route matching “${routeQuery}”`);
        return;
      }
      seeds = matched.slice(0, 12).map((n) => n.id);
      setMatchInfo(
        matched.length === 1
          ? `Focused ${(matched[0].data as { method?: string; path?: string }).method} ${(matched[0].data as { path?: string }).path}`
          : `Focused ${matched.length} routes matching “${routeQuery}”`
      );
    } else {
      setMatchInfo(null);
    }

    const focusIds = new Set<string>(seeds);
    for (const n of nds) {
      for (const sid of seeds) {
        if (n.id === sid || n.id.startsWith(`${sid}_s`)) focusIds.add(n.id);
      }
    }
    const focusNodes = nds.filter((n) => focusIds.has(n.id));
    requestAnimationFrame(() => {
      if (focusNodes.length) {
        fitView({
          nodes: focusNodes,
          padding: 0.28,
          minZoom: 0.2,
          maxZoom: 0.9,
          duration: 220,
        });
      } else {
        setViewport({ x: 40, y: 40, zoom: 0.55 }, { duration: 200 });
      }
    });
  }, [fitView, setViewport]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const graph = await fetchLiveApis({ scope, limit: 400, signal });
      setNodes(graph.nodes);
      setEdges(graph.edges as Edge[]);
      setMeta({ endpoints: graph.endpointCount, models: graph.modelCount });
      focusRoutes(graph.nodes);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError((err as Error).message);
      setNodes([]);
      setEdges([]);
    } finally {
      setLoading(false);
    }
  }, [scope, focusRoutes]);

  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const isLarge = nodes.length >= 40;

  const defaultEdgeOptions = useMemo(
    () => ({
      type: 'smoothstep' as const,
      animated: false,
      pathOptions: { borderRadius: 0, offset: 28 },
    }),
    []
  );

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100vw',
      height: '100vh',
      background: '#09090b',
      color: '#e4e4e7',
      fontFamily: 'JetBrains Mono, ui-monospace, monospace',
      overflow: 'hidden',
    }}>
      {/* Top bar */}
      <div style={{
        height: 48,
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 16px',
        background: 'rgba(9,9,11,0.98)',
        flexShrink: 0,
      }}>
        <Link href="/" style={{
          display: 'flex', alignItems: 'center', gap: 6,
          color: '#71717a', textDecoration: 'none', fontSize: 11,
        }}>
          <ArrowLeft size={12} /> Home
        </Link>

        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.08)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 24, height: 24, borderRadius: 7,
            background: 'linear-gradient(135deg, #38bdf8, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Satellite size={12} color="white" />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#f4f4f5' }}>API Map</div>
            <div style={{ fontSize: 9, color: '#52525b' }}>
              flowchart · if/switch → Model.method
            </div>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            focusRoutes(nodes, query);
          }}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find route… e.g. arshil"
            style={{
              width: 200,
              background: '#18181b',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#e4e4e7',
              fontSize: 11,
              borderRadius: 7,
              padding: '6px 10px',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#a1a1aa',
              fontSize: 11,
              borderRadius: 7,
              padding: '6px 10px',
              cursor: 'pointer',
            }}
          >
            Find
          </button>
        </form>

        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as typeof scope)}
          style={{
            background: '#18181b',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#e4e4e7',
            fontSize: 11,
            borderRadius: 7,
            padding: '6px 10px',
            outline: 'none',
          }}
        >
          {SCOPES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => load()}
          disabled={loading}
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            background: 'rgba(56,189,248,0.1)',
            border: '1px solid rgba(56,189,248,0.3)',
            color: '#38bdf8',
            fontSize: 11,
            borderRadius: 7,
            padding: '6px 12px',
            cursor: 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          <RefreshCw size={11} />
          {loading ? 'Parsing…' : 'Refresh'}
        </button>

        <button
          type="button"
          onClick={() => focusRoutes(nodes)}
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#a1a1aa',
            fontSize: 11,
            borderRadius: 7,
            padding: '6px 12px',
            cursor: 'pointer',
          }}
        >
          Recenter
        </button>

        <Link href="/editor?template=silkrute-live" style={{
          display: 'flex', alignItems: 'center', gap: 5,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          color: '#a1a1aa',
          fontSize: 11,
          borderRadius: 7,
          padding: '6px 12px',
          textDecoration: 'none',
        }}>
          <Layers2 size={11} /> Schema editor
        </Link>
      </div>

      {/* Status */}
      <div style={{
        height: 28,
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        fontSize: 10,
        color: '#71717a',
        gap: 12,
        flexShrink: 0,
      }}>
        {loading && <span>Running TypeScript AST over routes / controllers / services…</span>}
        {!loading && error && <span style={{ color: '#f87171' }}>{error}</span>}
        {!loading && !error && meta && (
          <span>
            {meta.endpoints} endpoints · {meta.models} models · {nodes.length} nodes · {edges.length} links
            <span style={{ color: '#52525b' }}>
              {' '}· search e.g. arshil · pink=control · green=read
            </span>
            {matchInfo && (
              <span style={{ color: '#38bdf8', marginLeft: 8 }}>{matchInfo}</span>
            )}
          </span>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          defaultViewport={{ x: 0, y: 0, zoom: 0.55 }}
          onlyRenderVisibleElements
          elevateNodesOnSelect={false}
          edgesFocusable={false}
          minZoom={0.08}
          maxZoom={1.4}
          defaultEdgeOptions={defaultEdgeOptions}
          proOptions={{ hideAttribution: true }}
          style={{ background: '#09090b' }}
        >
          <Background gap={24} size={1.5} color="rgba(255,255,255,0.04)" />
          <Controls showInteractive={false} />
          {!isLarge && (
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => {
                if (n.type === 'apiRouteNode') return '#38bdf8';
                if (n.type === 'controlNode') return '#f472b6';
                if (n.type === 'crudNode') return '#34d399';
                return '#6366f1';
              }}
              maskColor="rgba(0,0,0,0.55)"
              style={{
                background: 'rgba(9,9,11,0.9)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 12,
              }}
            />
          )}
        </ReactFlow>
      </div>
    </div>
  );
}

export default function ApisPage() {
  return (
    <ReactFlowProvider>
      <ApiEditorInner />
    </ReactFlowProvider>
  );
}
