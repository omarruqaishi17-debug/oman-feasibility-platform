// Equipment symbols drawn after ISO 10628-2 (outline drawings, 60×44 box): vessels with elliptical heads,
// cone-roof tanks, shell-and-tube exchangers, centrifugal pumps, compressors, tray columns, off-sheet connectors.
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
  const f2 = `stroke="${stroke}" stroke-width="1.2" fill="none" stroke-linecap="round"`;
  switch (kind) {
    case 'tank': // atmospheric storage tank, cone roof (ISO 10628 B.1)
      return `<path ${s} d="M12 14 L30 6 L48 14 V40 H12 Z"/><path ${f2} d="M12 14 H48"/>`;
    case 'silo': // silo with conical bottom
      return `<path ${s} d="M16 6 a14 3 0 0 1 28 0 V26 L34 38 H26 L16 26 Z"/><path ${f2} d="M16 26 H44"/>`;
    case 'pump': // centrifugal pump (Turton): casing, tangential discharge, base
      return `<circle ${s} cx="28" cy="24" r="11"/><path ${s} d="M28 13 H44 V18"/><path ${s} d="M20 32 L15 41 H41 L36 32"/><circle ${f2} cx="28" cy="24" r="3"/>`;
    case 'compressor': // compressor (Turton/ISO 10628): trapezoid, wide at suction
      return `<path ${s} d="M16 6 L44 14 V30 L16 38 Z"/><path ${f2} d="M44 22 H52 M8 22 H16"/>`;
    case 'reactor': // packed-bed reactor (Turton R-101): vessel with crossed catalyst bed
      return `<path ${s} d="M21 9 a9 5 0 0 1 18 0 V35 a9 5 0 0 1 -18 0 Z"/><path ${f2} d="M21 14 H39 M21 30 H39 M21 14 L39 30 M39 14 L21 30"/><path ${s} d="M30 1 V4 M30 40 V44"/>`;
    case 'column': // tray column (Turton T-101): tall shell, dashed trays, top and bottom nozzles
      return `<path ${s} d="M24 6 a6 4 0 0 1 12 0 V38 a6 4 0 0 1 -12 0 Z"/><path ${f2} stroke-dasharray="2 1.6" d="M24 11 H36 M24 15 H36 M24 19 H36 M24 23 H36 M24 27 H36 M24 31 H36 M24 35 H36"/><path ${s} d="M30 0 V2 M30 42 V44"/>`;
    case 'hx': // heat exchanger (Turton E-101 style): circle crossed by the service-side zigzag
      return `<circle ${s} cx="30" cy="22" r="13"/><path ${s} d="M14 34 L24 24 L30 28 L36 16 L46 10"/><path ${s} d="M41 10 H46 V15"/>`;
    case 'furnace': // fired heater (Turton H-101): radiant box, convection section, stack, coil
      return `<path ${s} d="M14 42 V22 L24 14 V4 H36 V14 L46 22 V42 Z"/><path ${f2} d="M18 38 L42 26 M18 32 L36 23 M24 38 L42 30"/><path ${s} d="M20 44 V42 M40 44 V42"/>`;
    case 'separator': // vertical flash drum (Turton V-102): heads, demister pad, inlet baffle
      return `<path ${s} d="M22 8 a8 5 0 0 1 16 0 V36 a8 5 0 0 1 -16 0 Z"/><path ${f2} d="M22 12 H38 M22 14 H38"/><path ${f2} d="M22 24 L29 28"/>`;
    case 'filter':
      return `<path ${s} d="M18 6 a12 4 0 0 1 24 0 V36 a12 4 0 0 1 -24 0 Z"/><path ${f2} d="M18 20 H42" stroke-dasharray="3 2"/>`;
    case 'dryer': // rotary dryer
      return `<path ${s} d="M8 14 L52 18 V30 L8 26 Z"/><circle ${s} cx="18" cy="34" r="3"/><circle ${s} cx="42" cy="36" r="3"/>`;
    case 'mixer': // agitated vessel
      return `<path ${s} d="M16 10 V32 a14 6 0 0 0 28 0 V10 Z"/><path ${s} d="M30 2 V30 M23 30 H37"/><path ${s} d="M24 26 l6 4 l6 -4"/>`;
    case 'extruder':
      return `<path ${s} d="M6 18 H44 L54 22 L44 26 H6 Z"/><path ${s} d="M14 6 H26 L23 18 H17 Z"/><path ${f2} d="M10 22 q3 -3 6 0 t6 0 t6 0 t6 0 t6 0"/>`;
    case 'conveyor':
      return `<rect ${s} x="6" y="18" width="48" height="10" rx="5"/><circle ${s} cx="11" cy="23" r="3.5"/><circle ${s} cx="49" cy="23" r="3.5"/>`;
    case 'electrolyser': // cell stack with electrodes and DC supply
      return `<rect ${s} x="10" y="12" width="40" height="26" rx="2"/><path ${f2} d="M16 12 V38 M22 12 V38 M28 12 V38 M34 12 V38 M40 12 V38 M46 12 V38"/><path ${s} d="M18 12 V4 H24 M42 12 V4 H36"/><path ${f2} d="M20 4 h2 m-1 -1 v2 M38 4 h2"/>`;
    case 'membrane':
      return `<rect ${s} x="8" y="12" width="44" height="20" rx="3"/><path ${s} d="M8 32 L52 12"/>`;
    case 'pv':
      return `<path ${s} d="M8 34 l8 -24 h36 l-8 24 z"/><path ${f2} d="M12 22 h36 M26 10 l-6 24 M38 10 l-6 24"/>`;
    case 'inverter':
      return `<rect ${s} x="12" y="8" width="36" height="28"/><path ${s} d="M12 36 L48 8"/><path ${f2} d="M17 16 h9 M32 28 q3 -4 6 0 t6 0"/>`;
    case 'grid':
      return `<path ${s} d="M30 4 l-12 36 M30 4 l12 36 M20 16 h20 M16 28 h28"/>`;
    case 'cooler': // air cooler (fin-fan): tube bundle with fan
      return `<rect ${s} x="10" y="20" width="40" height="10"/><path ${f2} d="M14 25 H46"/><path ${s} d="M22 12 L30 16 L38 12 M22 20 L30 16 L38 20"/><path ${s} d="M30 16 V20"/>`;
    case 'package':
      return `<path ${s} d="M12 14 l18 -8 l18 8 v18 l-18 8 l-18 -8 z M12 14 l18 8 l18 -8 M30 22 v18"/>`;
    case 'product': // product terminal (Turton): circle, right half filled
      return `<circle ${s} cx="30" cy="22" r="12"/><path class="solid" d="M30 10 a12 12 0 0 1 0 24 Z" fill="${stroke}"/>`;
    case 'feed': // feed terminal (Turton): circle, left half filled
      return `<circle ${s} cx="30" cy="22" r="12"/><path class="solid" d="M30 10 a12 12 0 0 0 0 24 Z" fill="${stroke}"/>`;
    case 'utility':
      return `<circle ${s} cx="30" cy="22" r="13"/><path ${s} d="M24 22 h12 M30 16 v12"/>`;
    case 'waste':
      return `<path ${s} d="M16 10 h28 l-4 30 h-20 z M12 10 h36"/><path ${f2} d="M24 16 v18 M36 16 v18"/>`;
    case 'greenhouse':
      return `<path ${s} d="M8 40 v-20 q22 -20 44 0 v20 z"/><path ${f2} d="M30 6 v34 M8 28 h44"/>`;
    case 'customer':
      return `<circle ${s} cx="30" cy="12" r="7"/><path ${s} d="M16 40 q0 -18 14 -18 q14 0 14 18 z"/>`;
    case 'storage':
      return `<path ${s} d="M8 40 v-22 l22 -12 l22 12 v22 z"/><path ${f2} d="M20 40 v-12 h20 v12"/>`;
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
