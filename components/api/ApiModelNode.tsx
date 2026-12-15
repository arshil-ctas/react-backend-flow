'use client';

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Database } from 'lucide-react';

type ApiModelData = {
  modelName: string;
  methods?: string[];
};

function methodColor(method: string): string {
  const m = method.toLowerCase();
  if (m.startsWith('find') || m === 'aggregate' || m === 'countDocuments' || m === 'distinct' || m === 'exists') {
    return '#34d399';
  }
  if (m === 'create' || m === 'insertMany' || m === 'save') return '#38bdf8';
  if (m.startsWith('update') || m.startsWith('replace') || m.includes('AndUpdate')) return '#fbbf24';
  if (m.startsWith('delete') || m === 'remove' || m.includes('AndDelete')) return '#f87171';
  if (m === 'bulkWrite') return '#c084fc';
  return '#94a3b8';
}

function ApiModelNodeInner({ data, selected }: NodeProps) {
  const d = data as ApiModelData;
  const methods = d.methods ?? [];

  return (
    <div
      style={{
        width: 260,
        borderRadius: 14,
        background: 'rgba(9,9,11,0.97)',
        border: selected ? '1.5px solid rgba(99,102,241,0.7)' : '1px solid rgba(99,102,241,0.2)',
        boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
        overflow: 'visible',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#6366f1', width: 10, height: 10, border: '2px solid #09090b' }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          background: 'rgba(99,102,241,0.08)',
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(99,102,241,0.15)',
            border: '1px solid rgba(99,102,241,0.3)',
            color: '#818cf8',
          }}
        >
          <Database size={12} />
        </div>
        <div>
          <p style={{ margin: 0, color: '#f4f4f5', fontSize: 13, fontWeight: 700 }}>{d.modelName}</p>
          <p style={{ margin: 0, color: '#52525b', fontSize: 9 }}>
            mongoose · {methods.length} op{methods.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      <div style={{ padding: '8px 10px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {methods.map((m) => {
          const c = methodColor(m);
          return (
            <div
              key={m}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 7px',
                borderRadius: 6,
                background: `${c}10`,
                border: `1px solid ${c}28`,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: 99, background: c }} />
              <span style={{ fontSize: 10, color: '#a1a1aa', fontFamily: 'JetBrains Mono, monospace' }}>
                {d.modelName}
              </span>
              <span style={{ color: '#3f3f46' }}>.</span>
              <span style={{ fontSize: 10, color: c, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                {m}
              </span>
            </div>
          );
        })}
        {methods.length === 0 && (
          <span style={{ fontSize: 10, color: '#52525b' }}>no methods detected</span>
        )}
      </div>
    </div>
  );
}

export const ApiModelNode = memo(ApiModelNodeInner);
