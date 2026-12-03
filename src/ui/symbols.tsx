// Simplified equipment symbols in the spirit of ISO 10628 / ISA-5.1 (outline drawings, 60×44 box).
// Shared by the interactive PFD (React Flow) and the static SVG used in reports and draw.io export.

export const SYMBOL_LABEL: Record<string, string> = {
  feed: 'Feed / supply', tank: 'Storage tank', silo: 'Silo / hopper', pump: 'Pump', compressor: 'Compressor', reactor: 'Reactor', column: 'Column',
  hx: 'Heat exchanger', furnace: 'Furnace / fired heater', separator: 'Separator / vessel', filter: 'Filter', dryer: 'Dryer', mixer: 'Mixer / agitated vessel',
  extruder: 'Extruder', conveyor: 'Conveyor', electrolyser: 'Electrolyser', membrane: 'Membrane unit', pv: 'PV array', inverter: 'Inverter / transformer',
  grid: 'Grid connection', cooler: 'Cooler / chiller', package: 'Packaging', product: 'Product / dispatch', utility: 'Utility', waste: 'Waste / effluent',
  greenhouse: 'Greenhouse', process: 'Process step', customer: 'Customer', storage: 'Warehouse / store', press: 'Press', crusher: 'Crusher / shredder', truck: 'Truck / logistics',
};

/** SVG markup (string) for a symbol, drawn with `stroke` colour, for export. */
export function symbolSvg(kind: string, stroke = '#1c2430', fill = 'none'): string {
  const s = `stroke="${stroke}" stroke-width="1.6" fill="${fill}" stroke-linejoin="round" stroke-linecap="round"`;
  switch (kind) {
    case 'tank':
      return `<path ${s} d="M14 8 h32 v28 a16 4 0 0 1 -32 0 z"/><ellipse ${s} cx="30" cy="8" rx="16" ry="4"/>`;
    case 'silo':
      return `<path ${s} d="M16 4 h28 v22 l-10 12 h-8 l-10 -12 z"/>`;
    case 'pump':
      return `<circle ${s} cx="30" cy="24" r="13"/><path ${s} d="M30 11 h16 M22 34 l-6 8 h28 l-6 -8"/>`;
    case 'compressor':
      return `<circle ${s} cx="30" cy="22" r="14"/><path ${s} d="M19 13 l22 4 M19 31 l22 -4"/>`;
    case 'reactor':
      return `<rect ${s} x="18" y="4" width="24" height="36" rx="10"/><path ${s} d="M30 0 v14 M24 14 h12"/>`;
    case 'column':
      return `<rect ${s} x="23" y="2" width="14" height="40" rx="7"/><path ${s} d="M23 12 h14 M23 20 h14 M23 28 h14"/>`;
    case 'hx':
      return `<circle ${s} cx="30" cy="22" r="14"/><path ${s} d="M16 22 l6 -6 l6 12 l6 -12 l6 12 l4 -6"/>`;
    case 'furnace':
      return `<path ${s} d="M14 40 v-26 l16 -10 l16 10 v26 z"/><path ${s} d="M24 36 q6 -14 6 -6 q4 -8 6 6"/>`;
    case 'separator':
      return `<rect ${s} x="8" y="12" width="44" height="20" rx="10"/><path ${s} d="M22 12 v20"/>`;
    case 'filter':
      return `<rect ${s} x="12" y="8" width="36" height="28"/><path ${s} d="M12 8 l36 28" stroke-dasharray="3 3"/>`;
    case 'dryer':
      return `<rect ${s} x="8" y="12" width="44" height="20" rx="3"/><path ${s} d="M14 22 q4 -6 8 0 t8 0 t8 0 t8 0"/>`;
    case 'mixer':
      return `<path ${s} d="M14 8 v26 a16 6 0 0 0 32 0 v-26"/><path ${s} d="M30 2 v28 M22 30 h16"/>`;
    case 'extruder':
      return `<path ${s} d="M6 16 h40 l8 6 l-8 6 h-40 z"/><path ${s} d="M14 8 h10 l-3 8 h-4 z M10 22 q4 -4 8 0 t8 0 t8 0 t8 0"/>`;
    case 'conveyor':
      return `<rect ${s} x="6" y="18" width="48" height="10" rx="5"/><circle ${s} cx="12" cy="23" r="3"/><circle ${s} cx="48" cy="23" r="3"/>`;
    case 'electrolyser':
      return `<rect ${s} x="10" y="8" width="40" height="28"/><path ${s} d="M20 8 v28 M30 8 v28 M40 8 v28"/><path ${s} d="M22 2 l-4 6 h6 l-4 6"/>`;
    case 'membrane':
      return `<rect ${s} x="8" y="12" width="44" height="20"/><path ${s} d="M8 32 L52 12"/>`;
    case 'pv':
      return `<path ${s} d="M8 34 l8 -24 h36 l-8 24 z M14 22 h34 M26 10 l-6 24 M38 10 l-6 24"/>`;
    case 'inverter':
      return `<rect ${s} x="12" y="8" width="36" height="28"/><path ${s} d="M12 36 L48 8 M18 18 h8 M34 28 q3 -4 6 0 t6 0"/>`;
    case 'grid':
      return `<path ${s} d="M30 4 l-12 36 M30 4 l12 36 M20 16 h20 M16 28 h28 M30 4 v36"/>`;
    case 'cooler':
      return `<rect ${s} x="10" y="10" width="40" height="24"/><path ${s} d="M30 14 v16 M22 18 l16 8 M22 26 l16 -8"/>`;
    case 'package':
      return `<path ${s} d="M12 14 l18 -8 l18 8 v18 l-18 8 l-18 -8 z M12 14 l18 8 l18 -8 M30 22 v18"/>`;
    case 'product':
      return `<path ${s} d="M8 10 h34 l10 12 l-10 12 h-34 z"/>`;
    case 'feed':
      return `<path ${s} d="M18 10 h34 v24 h-34 l-10 -12 z"/>`;
    case 'utility':
      return `<circle ${s} cx="30" cy="22" r="14"/><path ${s} d="M24 22 h12 M30 16 v12"/>`;
    case 'waste':
      return `<path ${s} d="M16 10 h28 l-4 30 h-20 z M12 10 h36 M24 16 v18 M36 16 v18"/>`;
    case 'greenhouse':
      return `<path ${s} d="M8 40 v-20 q22 -20 44 0 v20 z M30 6 v34 M8 28 h44"/>`;
    case 'customer':
      return `<circle ${s} cx="30" cy="12" r="7"/><path ${s} d="M16 40 q0 -18 14 -18 q14 0 14 18 z"/>`;
    case 'storage':
      return `<path ${s} d="M8 40 v-22 l22 -12 l22 12 v22 z M20 40 v-12 h20 v12"/>`;
    case 'press':
      return `<rect ${s} x="14" y="4" width="32" height="8"/><path ${s} d="M30 12 v10 M18 22 h24 v6 h-24 z M10 40 h40 v-8 h-40 z"/>`;
    case 'crusher':
      return `<path ${s} d="M12 6 h36 l-8 18 h-20 z"/><circle ${s} cx="24" cy="32" r="7"/><circle ${s} cx="36" cy="32" r="7"/>`;
    case 'truck':
      return `<path ${s} d="M6 12 h30 v20 h-30 z M36 18 h10 l8 8 v6 h-18 z"/><circle ${s} cx="16" cy="36" r="4"/><circle ${s} cx="44" cy="36" r="4"/>`;
    default:
      return `<rect ${s} x="8" y="8" width="44" height="28" rx="4"/>`;
  }
}

export function SymbolIcon({ kind, size = 60 }: { kind: string; size?: number }) {
  return <svg width={size} height={(size * 44) / 60} viewBox="0 0 60 44" aria-hidden dangerouslySetInnerHTML={{ __html: symbolSvg(kind, 'currentColor') }} />;
}
