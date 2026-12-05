import { addEdge, Background, BackgroundVariant, Controls, Panel as FlowPanel, Handle, MarkerType, Position, ReactFlow, useEdgesState, useNodesState, type Connection, type Edge, type Node, type NodeProps } from '@xyflow/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { currentDiagram, defaultDiagram } from '../lib/diagram';
import { exportDiagram, type DEdge, type DNode } from '../lib/diagramExport';
import { useProject } from '../state';
import { Note, PageHead, Panel } from '../ui/components';
import { SYMBOL_LABEL, SymbolIcon } from '../ui/symbols';

type PNodeData = { label: string; symbol: string; tag?: string };
const EDGE_STYLE: Record<string, { stroke: string; dash?: string }> = {
  material: { stroke: 'var(--text)' },
  utility: { stroke: 'var(--chart-1)', dash: '6 4' },
  waste: { stroke: 'var(--chart-5)' },
  energy: { stroke: 'var(--chart-2)' },
  info: { stroke: 'var(--muted)', dash: '2 3' },
};

function PfdNode({ data, selected }: NodeProps<Node<PNodeData>>) {
  return (
    <div className={`pfd-node${selected ? ' sel' : ''}`}>
      <Handle type="target" position={Position.Left} style={{ top: 50 }} />
      <div className="pfd-tag">{data.tag ?? '\u00a0'}</div>
      <SymbolIcon kind={data.symbol} size={80} />
      <div className="pfd-label">{data.label}</div>
      <Handle type="source" position={Position.Right} style={{ top: 50 }} />
    </div>
  );
}
const nodeTypes = { pfd: PfdNode };

const toFlow = (d: { nodes: DNode[]; edges: DEdge[] }) => ({
  nodes: d.nodes.map<Node<PNodeData>>((n) => ({ id: n.id, type: 'pfd', position: { x: n.x, y: n.y }, data: { label: n.label, symbol: n.symbol, tag: n.tag } })),
  edges: d.edges.map<Edge>((e) => edgeOf(e)),
});
function edgeOf(e: DEdge): Edge {
  const st = EDGE_STYLE[e.kind ?? 'material'] ?? EDGE_STYLE.material;
  const text = [e.stream ? `⟨${e.stream}⟩` : '', e.label ?? ''].filter(Boolean).join(' ');
  return { id: e.id, source: e.from, target: e.to, label: text || undefined, type: 'step', data: { kind: e.kind ?? 'material', label: e.label, stream: e.stream }, style: { stroke: st.stroke, strokeWidth: 1.8, strokeDasharray: st.dash }, markerEnd: { type: MarkerType.ArrowClosed, color: st.stroke, width: 16, height: 16 }, labelStyle: { fontSize: 11, fontWeight: 600, fill: 'var(--text)' }, labelBgStyle: { fill: 'var(--panel)' }, labelBgPadding: [4, 2], labelBgBorderRadius: 4 };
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
            <button className="btn sm" onClick={() => doExport('svg')}>SVG</button>
            <button className="btn sm" onClick={() => doExport('png')}>PNG</button>
            <button className="btn sm" onClick={() => doExport('pdf')}>PDF</button>
            <button className="btn sm" onClick={() => doExport('drawio')}>draw.io</button>
          </>
        }
      />
      {msg && <Note tone="warn">{msg}</Note>}
      <div className="pfd-grid">
        <div className="pfd-wrap">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={({ nodes: ns, edges: es }) => setSel(ns[0]?.id ?? es[0]?.id ?? null)}
            fitView
            fitViewOptions={{ padding: 0.06 }}
            minZoom={0.2}
            snapToGrid
            snapGrid={[10, 10]}
            deleteKeyCode={['Delete', 'Backspace']}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Lines} gap={40} color="var(--chart-grid)" />
            <FlowPanel position="bottom-right" className="title-block">
              <div><span>Drawing</span><b>{tpl.pfd.diagramType === 'PFD' ? 'PFD-001' : 'WF-001'}</b></div>
              <div><span>Project</span><b>{spec.name}</b></div>
              <div><span>Basis</span><b>{analysis.result.inputs.capacity.toLocaleString('en')} {analysis.result.inputs.unit}/yr · {analysis.built.location.name}</b></div>
              <div><span>Status</span><b>Preliminary · Rev A</b></div>
            </FlowPanel>
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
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
