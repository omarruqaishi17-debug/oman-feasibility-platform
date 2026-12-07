import { addEdge, Background, BackgroundVariant, BaseEdge, Controls, EdgeLabelRenderer, getSmoothStepPath, Panel as FlowPanel, Handle, MarkerType, Position, ReactFlow, useEdgesState, useNodesState, type Connection, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { currentDiagram, defaultDiagram } from '../lib/diagram';
import { exportDiagram, type DEdge, type DNode } from '../lib/diagramExport';
import { useProject } from '../state';
import { Note, PageHead, Panel } from '../ui/components';
import { SYMBOL_LABEL, SymbolIcon } from '../ui/symbols';

const Plant3D = lazy(() => import('../ui/Plant3D'));

type PNodeData = { label: string; symbol: string; tag?: string };
const EDGE_STYLE: Record<string, { stroke: string; dash?: string }> = {
  material: { stroke: 'var(--text)' },
  utility: { stroke: 'var(--chart-1)', dash: '6 4' },
  waste: { stroke: 'var(--chart-5)' },
  energy: { stroke: 'var(--chart-2)' },
  info: { stroke: 'var(--muted)', dash: '2 3' },
};

const TERMINAL = new Set(['feed', 'product', 'waste', 'utility', 'customer']);
// Turton-style node: equipment shows its tag only (names are in the legend strip above the drawing);
// feeds and products show their stream name beside the half-filled terminal circle.
function PfdNode({ data, selected }: NodeProps<Node<PNodeData>>) {
  const term = TERMINAL.has(data.symbol) && !data.tag;
  return (
    <div className={`pfd-node${selected ? ' sel' : ''}${term ? ' term' : ''}`} title={data.label}>
      <Handle type="target" position={Position.Left} style={{ top: 50 }} />
      <div className="pfd-tag">{term ? '\u00a0' : data.tag ?? '\u00a0'}</div>
      <SymbolIcon kind={data.symbol} size={80} />
      <div className="pfd-label">{term || !data.tag ? data.label : ''}</div>
      <Handle type="source" position={Position.Right} style={{ top: 50 }} />
    </div>
  );
}
const nodeTypes = { pfd: PfdNode };

// Stream line with its number in a diamond (Turton convention); utility streams carry a short utility tag instead.
function StreamEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style, markerEnd, data, selected }: EdgeProps) {
  const [path, lx, ly] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 0 });
  const d = (data ?? {}) as { kind?: string; label?: string; stream?: number };
  const util = d.kind === 'utility' || d.kind === 'energy';
  return (
    <>
      <BaseEdge id={id} path={path} style={{ ...style, strokeWidth: selected ? 2.6 : 1.6 }} markerEnd={markerEnd} />
      <EdgeLabelRenderer>
        <div className={`pfd-stream${util ? ' util' : ''}${selected ? ' sel' : ''}`} style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)` }} title={[d.stream ? `Stream ${d.stream}` : '', d.label].filter(Boolean).join(': ')}>
          {util ? <i>{utilTag(d.label)}</i> : d.stream ? <span>{d.stream}</span> : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
const edgeTypes = { stream: StreamEdge };
/** Short utility tag as on Turton drawings (cw, lps, mps, hps, el …). */
function utilTag(label?: string): string {
  const l = (label ?? '').toLowerCase();
  if (/cool|cw\b|water/.test(l)) return 'cw';
  if (/hp steam|high.?pres/.test(l)) return 'hps';
  if (/mp steam/.test(l)) return 'mps';
  if (/steam/.test(l)) return 'lps';
  if (/power|electric|mw|kw/.test(l)) return 'el';
  if (/gas|fuel/.test(l)) return 'fg';
  return (label ?? 'util').split(/\s+/)[0].slice(0, 6);
}

const toFlow = (d: { nodes: DNode[]; edges: DEdge[] }) => ({
  nodes: d.nodes.map<Node<PNodeData>>((n) => ({ id: n.id, type: 'pfd', position: { x: n.x, y: n.y }, data: { label: n.label, symbol: n.symbol, tag: n.tag } })),
  edges: d.edges.map<Edge>((e) => edgeOf(e)),
});
function edgeOf(e: DEdge): Edge {
  const st = EDGE_STYLE[e.kind ?? 'material'] ?? EDGE_STYLE.material;
  const text = [e.stream ? `⟨${e.stream}⟩` : '', e.label ?? ''].filter(Boolean).join(' ');
  void text;
  return { id: e.id, source: e.from, target: e.to, type: 'stream', data: { kind: e.kind ?? 'material', label: e.label, stream: e.stream }, style: { stroke: st.stroke, strokeWidth: 1.8, strokeDasharray: st.dash }, markerEnd: { type: MarkerType.ArrowClosed, color: st.stroke, width: 16, height: 16 } };
}

export default function Pfd() {
  const { spec, analysis, update } = useProject();
  const tpl = analysis.built.template;
  const initial = useMemo(() => toFlow(currentDiagram(spec, tpl)), [tpl.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<PNodeData>>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [sel, setSel] = useState<string | null>(null);
  const [edgeKind, setEdgeKind] = useState('material');
  const [newSym, setNewSym] = useState('process');
  const [msg, setMsg] = useState('');
  const [duo, setDuo] = useState<'side' | 'stack'>(() => (typeof window !== 'undefined' && window.innerWidth >= 1500 ? 'side' : 'stack'));

  const asDiagram = useCallback((): { nodes: DNode[]; edges: DEdge[] } => ({
    nodes: nodes.map((n) => ({ id: n.id, label: n.data.label, symbol: n.data.symbol, tag: n.data.tag, x: n.position.x, y: n.position.y })),
    edges: edges.map((e) => ({ id: e.id, from: e.source, to: e.target, label: (e.data as { label?: string })?.label, kind: (e.data as { kind?: string })?.kind ?? 'material', stream: (e.data as { stream?: number })?.stream })),
  }), [nodes, edges]);

  // Persist edits (debounced through the project autosave).
  useEffect(() => {
    const h = window.setTimeout(() => {
      const d = asDiagram();
      const def = defaultDiagram(tpl);
      if (JSON.stringify(d) !== JSON.stringify(spec.pfdEdit ?? def)) update((s) => ({ ...s, pfdEdit: d }));
    }, 600);
    return () => window.clearTimeout(h);
  }, [nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps

  const onConnect = useCallback((c: Connection) => setEdges((es) => addEdge(edgeOf({ id: `e${Date.now()}`, from: c.source!, to: c.target!, kind: edgeKind, stream: es.reduce((m, x) => Math.max(m, (x.data as { stream?: number })?.stream ?? 0), 0) + 1 }), es)), [edgeKind, setEdges]);
  const selNode = nodes.find((n) => n.id === sel);
  // The 3D model follows the live diagram (debounced so dragging stays smooth).
  const [diagram3d, setDiagram3d] = useState(() => asDiagram());
  useEffect(() => {
    const h = window.setTimeout(() => setDiagram3d(asDiagram()), 400);
    return () => window.clearTimeout(h);
  }, [asDiagram]);
  const selectFrom3d = useCallback((id: string | null) => {
    setNodes((ns) => ns.map((n) => (n.selected === (n.id === id) ? n : { ...n, selected: n.id === id })));
    setEdges((es) => es.map((e) => (e.selected ? { ...e, selected: false } : e)));
    setSel(id);
  }, [setNodes, setEdges]);
  const selEdge = edges.find((e) => e.id === sel);

  const doExport = async (k: 'svg' | 'png' | 'pdf' | 'drawio') => {
    setMsg('');
    const ok = await exportDiagram(k, asDiagram().nodes, asDiagram().edges, `${tpl.pfd.diagramType}: ${spec.name}`, `${spec.name.replace(/[^\w-]+/g, '_')}_${tpl.pfd.diagramType === 'PFD' ? 'PFD' : 'workflow'}`);
    if (!ok) setMsg('Download was not completed.');
  };

  return (
    <div className="page">
      <PageHead
        title="Process flow diagram"
        desc={`${tpl.pfd.diagramType === 'PFD' ? 'Process flow diagram' : 'Operational workflow diagram'} generated from the ${tpl.name} archetype. Drag to rearrange, connect handles to add streams, select an item to rename or delete it. Symbols are simplified after ISO 10628.`}
        actions={
          <>
            <span className="seg" role="group" aria-label="2D and 3D arrangement">
              <button className={duo === 'side' ? 'on' : ''} onClick={() => setDuo('side')}>2D | 3D side by side</button>
              <button className={duo === 'stack' ? 'on' : ''} onClick={() => setDuo('stack')}>Stacked</button>
            </span>
            <button className="btn sm" onClick={() => doExport('svg')}>SVG</button>
            <button className="btn sm" onClick={() => doExport('png')}>PNG</button>
            <button className="btn sm" onClick={() => doExport('pdf')}>PDF</button>
            <button className="btn sm" onClick={() => doExport('drawio')}>draw.io</button>
          </>
        }
      />
      {msg && <Note tone="warn">{msg}</Note>}
      <div className={`pfd-duo ${duo}`}>
        <div className="pfd-sheet">
        <div className="pfd-legend" aria-label="Equipment list">
          {nodes.filter((n) => n.data.tag).sort((a, b) => (a.data.tag ?? '').localeCompare(b.data.tag ?? '', 'en', { numeric: true })).map((n) => (
            <button key={n.id} className={`pfd-leg${sel === n.id ? ' on' : ''}`} onClick={() => selectFrom3d(n.id)}>
              <b>{n.data.tag}</b>
              <span>{n.data.label}</span>
            </button>
          ))}
        </div>
        <div className="pfd-wrap">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={({ nodes: ns, edges: es }) => setSel(ns[0]?.id ?? es[0]?.id ?? null)}
            fitView
            fitViewOptions={{ padding: 0.1 }}
            minZoom={0.2}
            snapToGrid
            snapGrid={[10, 10]}
            deleteKeyCode={['Delete', 'Backspace']}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--chart-grid)" />
            <FlowPanel position="bottom-right" className="title-block">
              <div><span>Drawing</span><b>{tpl.pfd.diagramType === 'PFD' ? 'PFD-001' : 'WF-001'}</b></div>
              <div><span>Project</span><b>{spec.name}</b></div>
              <div><span>Basis</span><b>{analysis.result.inputs.capacity.toLocaleString('en')} {analysis.result.inputs.unit}/yr · {analysis.built.location.name}</b></div>
              <div><span>Status</span><b>Preliminary · Rev A</b></div>
            </FlowPanel>
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        </div>
        <section className="pfd-3d" aria-labelledby="pfd3d-title">
          {duo === 'stack' && (
          <div className="plant3d-head">
            <div>
              <span className="eyebrow">Same diagram, in 3D</span>
              <h2 id="pfd3d-title">Your plant, assembled from this diagram</h2>
            </div>
            <p className="muted">Every symbol above becomes equipment and every stream a pipe. Edit the diagram and the 3D model rebuilds. Click equipment in either view to highlight it in both.</p>
          </div>
          )}
          <Suspense fallback={<div className="plant3d-stage plant3d-loading">Loading the 3D model…</div>}>
            <Plant3D nodes={diagram3d.nodes} edges={diagram3d.edges} title={`${spec.name}`} subtitle={`${analysis.result.inputs.capacity.toLocaleString('en')} ${analysis.result.inputs.unit}/yr · ${analysis.built.location.name}. Drag to rotate 360°, scroll or pinch to zoom; click equipment to find it on the diagram.`} selectedId={selNode?.id ?? null} onSelect={selectFrom3d} compact={duo === 'side'} />
          </Suspense>
        </section>
      </div>
      <Panel title="Stream table" sub="Numbered streams as on the drawing (diamonds). Mass balances are not computed at this screening stage.">
        <div className="table-wrap">
          <table className="t compact">
            <thead><tr><th>Stream</th><th>From</th><th>To</th><th>Description</th><th>Type</th></tr></thead>
            <tbody>
              {[...edges].sort((x, y) => ((x.data as { stream?: number })?.stream ?? 999) - ((y.data as { stream?: number })?.stream ?? 999)).map((e) => {
                const d = e.data as { stream?: number; label?: string; kind?: string };
                const nm = (id: string) => { const n = nodes.find((q) => q.id === id); return n ? `${n.data.tag ? n.data.tag + ' ' : ''}${n.data.label}` : id; };
                return (
                  <tr key={e.id} className={sel === e.id ? 'sel' : ''}>
                    <td><span className="pfd-diamond">{d.stream ?? '–'}</span></td>
                    <td className="small">{nm(e.source)}</td>
                    <td className="small">{nm(e.target)}</td>
                    <td className="small">{d.label ?? '—'}</td>
                    <td className="small muted">{d.kind ?? 'material'}{d.kind === 'utility' || d.kind === 'energy' ? ` (${utilTag(d.label)})` : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="pfd-grid">
        <div className="stack">
          <Panel title="Edit">
            <div className="stack">
              {selNode && (
                <>
                  <div className="field">
                    <label>Equipment label</label>
                    <input type="text" value={selNode.data.label} onChange={(e) => setNodes((ns) => ns.map((n) => (n.id === selNode.id ? { ...n, data: { ...n.data, label: e.target.value } } : n)))} />
                  </div>
                  <div className="field">
                    <label>Symbol</label>
                    <select value={selNode.data.symbol} onChange={(e) => setNodes((ns) => ns.map((n) => (n.id === selNode.id ? { ...n, data: { ...n.data, symbol: e.target.value } } : n)))}>
                      {Object.entries(SYMBOL_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <button className="btn sm danger" onClick={() => { setNodes((ns) => ns.filter((n) => n.id !== selNode.id)); setEdges((es) => es.filter((e) => e.source !== selNode.id && e.target !== selNode.id)); setSel(null); }}>Delete equipment</button>
                </>
              )}
              {selEdge && (
                <>
                  <div className="field">
                    <label>Stream label</label>
                    <input type="text" value={(selEdge.data as { label?: string })?.label ?? ''} onChange={(e) => setEdges((es) => es.map((x) => (x.id === selEdge.id ? edgeOf({ id: x.id, from: x.source, to: x.target, label: e.target.value, kind: (x.data as { kind?: string })?.kind, stream: (x.data as { stream?: number })?.stream }) : x)))} />
                  </div>
                  <div className="field">
                    <label>Stream type</label>
                    <select value={(selEdge.data as { kind?: string })?.kind ?? 'material'} onChange={(e) => setEdges((es) => es.map((x) => (x.id === selEdge.id ? edgeOf({ id: x.id, from: x.source, to: x.target, label: (x.data as { label?: string })?.label, kind: e.target.value, stream: (x.data as { stream?: number })?.stream }) : x)))}>
                      {Object.keys(EDGE_STYLE).map((k) => <option key={k}>{k}</option>)}
                    </select>
                  </div>
                  <button className="btn sm danger" onClick={() => { setEdges((es) => es.filter((e) => e.id !== selEdge.id)); setSel(null); }}>Delete stream</button>
                </>
              )}
              {!selNode && !selEdge && <div className="small muted">Select equipment or a stream to edit it.</div>}
              <hr style={{ border: 0, borderTop: '1px solid var(--border)', width: '100%' }} />
              <div className="field">
                <label>Add equipment</label>
                <div className="row">
                  <select value={newSym} onChange={(e) => setNewSym(e.target.value)} style={{ flex: 1 }}>
                    {Object.entries(SYMBOL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button className="btn sm" onClick={() => { const id = `n${Date.now()}`; setNodes((ns) => [...ns, { id, type: 'pfd', position: { x: 40, y: 320 }, data: { label: SYMBOL_LABEL[newSym], symbol: newSym } }]); setSel(id); }}>Add</button>
                </div>
              </div>
              <div className="field">
                <label>New connections are</label>
                <select value={edgeKind} onChange={(e) => setEdgeKind(e.target.value)}>
                  {Object.keys(EDGE_STYLE).map((k) => <option key={k}>{k}</option>)}
                </select>
              </div>
              <button className="btn sm ghost" onClick={() => { const d = toFlow(defaultDiagram(tpl)); setNodes(d.nodes); setEdges(d.edges); update((s) => ({ ...s, pfdEdit: undefined })); }}>Reset to generated diagram</button>
            </div>
          </Panel>
          <Panel title="Legend">
            <div className="legend" style={{ flexDirection: 'column', gap: 6 }}>
              {Object.entries(EDGE_STYLE).map(([k, v]) => (
                <span key={k}>
                  <svg width="26" height="6"><line x1="0" y1="3" x2="26" y2="3" stroke={v.stroke} strokeWidth="2" strokeDasharray={v.dash} /></svg> {k} stream
                </span>
              ))}
            </div>
          </Panel>
        </div>
      </div>
      <Panel title="Equipment list (from archetype)">
        <ol className="small" style={{ margin: 0, paddingInlineStart: 20, columns: 2 }}>
          {tpl.equipmentList.map((e) => <li key={e}>{e}</li>)}
        </ol>
      </Panel>
    </div>
  );
}
