'use client';

import React, { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Globe } from 'lucide-react';

type Assignment = {
  model: string;
  method: string;
  label: string;
  color: string;
};

type ApiRouteData = {
  method: string;
  path: string;
  scope?: string;
  handler?: string;
  color?: string;
  models?: Array<{ model: string; methods: string[] }>;
  assignments?: Assignment[];
};

function ApiRouteNodeInner({ data, selected }: NodeProps) {
  const d = data as ApiRouteData;
  const color = d.color || '#38bdf8';
  const assignments =
    d.assignments ??
    (d.models ?? []).flatMap((t) =>
      t.methods.map((method) => ({
        model: t.model,
        method,
        label: `${t.model}.${method}`,
        color: '#94a3b8',
      }))
    );

  return (
    <div
      style={{
        width: 360,
        borderRadius: 14,
        background: 'rgba(9,9,11,0.97)',
        border: selected ? `1.5px solid ${color}` : '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
        overflow: 'visible',
      }}
    >
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: color, width: 10, height: 10, border: '2px solid #09090b' }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          background: `${color}10`,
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
            background: `${color}18`,
            border: `1px solid ${color}40`,
            color,
          }}
        >
          <Globe size={12} />
        </div>
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: '0.06em',
            padding: '2px 7px',
            borderRadius: 4,
            background: `${color}22`,
            color,
            border: `1px solid ${color}35`,
          }}
        >
          {d.method}
        </span>
        {d.scope && (
          <span style={{ fontSize: 9, color: '#52525b', marginLeft: 'auto' }}>{d.scope}</span>
        )}
      </div>

      <div style={{ padding: '10px 12px 8px' }}>
        <p
          style={{
            margin: 0,
            color: '#f4f4f5',
            fontSize: 11,
            fontFamily: 'JetBrains Mono, monospace',
            wordBreak: 'break-all',
            lineHeight: 1.45,
          }}
        >
          {d.path}
        </p>
        {d.handler && (
          <p style={{ margin: '6px 0 0', color: '#52525b', fontSize: 9 }}>
            handler · {d.handler}
          </p>
        )}
      </div>

      {/* Model.method assignments — readable without tracing edges */}
      <div
        style={{
          padding: '8px 10px 12px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          background: 'rgba(0,0,0,0.25)',
        }}
      >
        <p
          style={{
            margin: '0 0 7px',
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: '#52525b',
          }}
        >
          model assignments
        </p>
        {assignments.length === 0 ? (
          <p style={{ margin: 0, fontSize: 10, color: '#3f3f46' }}>No mongoose calls detected</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {assignments.slice(0, 10).map((a) => (
              <div
                key={a.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 7px',
                  borderRadius: 6,
                  background: `${a.color}12`,
                  border: `1px solid ${a.color}30`,
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 99,
                    background: a.color,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 10,
                    fontFamily: 'JetBrains Mono, monospace',
                    color: '#e4e4e7',
                    fontWeight: 600,
                  }}
                >
                  {a.model}
                </span>
                <span style={{ color: '#52525b', fontSize: 10 }}>.</span>
                <span
                  style={{
                    fontSize: 10,
                    fontFamily: 'JetBrains Mono, monospace',
                    color: a.color,
                    fontWeight: 700,
                  }}
                >
                  {a.method}
                </span>
              </div>
            ))}
            {assignments.length > 10 && (
              <span style={{ fontSize: 9, color: '#52525b', paddingLeft: 4 }}>
                +{assignments.length - 10} more
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const ApiRouteNode = memo(ApiRouteNodeInner);
