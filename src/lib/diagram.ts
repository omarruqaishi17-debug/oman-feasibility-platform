import type { Template } from '../data/templates';
import type { DEdge, DNode } from './diagramExport';

export function defaultDiagram(t: Template): { nodes: DNode[]; edges: DEdge[] } {
  return {
    nodes: t.pfd.nodes.map((n) => ({ id: n.id, label: n.label, symbol: n.symbol, x: n.col * 170, y: n.row * 140 })),
    edges: t.pfd.edges.map((e, k) => ({ id: `e${k}`, from: e.from, to: e.to, label: e.label, kind: e.kind ?? 'material' })),
  };
}

export function currentDiagram(spec: { pfdEdit?: { nodes: DNode[]; edges: DEdge[] } }, t: Template) {
  return spec.pfdEdit ?? defaultDiagram(t);
}
