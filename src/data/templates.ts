// Industry archetype library. Each archetype is an *engineering starting point*, not data about a real plant.
// Every number below is classed as an engineering estimate ('estimate') or reference value ('reference'),
// shown with its basis in the app, and can be overridden by the user or replaced by AI research.
import type { CapexFactors, LabourLine } from '../engine/types';

export type Symbol =
  | 'feed' | 'tank' | 'silo' | 'pump' | 'compressor' | 'reactor' | 'column' | 'hx' | 'furnace' | 'separator'
  | 'filter' | 'dryer' | 'mixer' | 'extruder' | 'conveyor' | 'electrolyser' | 'membrane' | 'pv' | 'inverter'
  | 'grid' | 'cooler' | 'package' | 'product' | 'utility' | 'waste' | 'greenhouse' | 'process' | 'customer' | 'storage' | 'press' | 'crusher' | 'truck';

export interface PfdNode { id: string; label: string; symbol: Symbol; col: number; row: number; equipment?: string }
export interface PfdEdge { from: string; to: string; label?: string; kind?: 'material' | 'utility' | 'waste' | 'energy' | 'info' }

export interface Technology { name: string; trl: number; selected?: boolean; pros: string; cons: string }

export interface Template {
  id: string;
  name: string;
  nameAr: string;
  sector: string;
  kind: 'process' | 'energy' | 'water' | 'agri' | 'food' | 'commercial' | 'service' | 'logistics';
  keywords: string[];
  unit: string;
  unitLong: string;
  capacityRef: number;
  capacityRange: [number, number];
  pvMWpRef?: number; // energy projects: capacity derived from location PV yield
  operatingHours: number;
  utilisation: number;
  rampUp: number[];
  constructionYears: number;
  capexPhasing: number[];
  lifetime: number;
  capexBasis: 'factorial' | 'installed';
  factorPreset: keyof typeof FACTOR_PRESETS;
  equipmentCostRef: number; // OMR at capacityRef
  scaleExponent: number;
  /** Largest single process train built in practice (units/yr). Above it the plant is N parallel trains (cost ∝ N^0.95). */
  maxTrainCapacity?: number;
  importedEquipmentShare: number;
  equipmentList: string[];
  costBasisNote: string;
  landAreaRef: number; // m2 at capacityRef
  landScaleExponent: number;
  landClass: 'heavy' | 'medium' | 'light' | 'clean' | 'commercial' | 'agri';
  rawMaterials: { name: string; qtyPerUnit: number; unit: string; price: number; importedShare: number; basis: string; dp?: string }[];
  electricityKwhPerUnit: number;
  electricityTariff: 'nonres' | 'crt' | 'agri' | 'ppa';
  waterM3PerUnit: number;
  waterPriceOverride?: { value: number; basis: string };
  gasMMBtuPerUnit: number;
  fuelLPerUnit: number;
  consumablesPerUnit: number;
  packagingPerUnit: number;
  transportTonnesPerUnit: number;
  market: 'export' | 'domestic' | 'local';
  byProducts: { name: string; qtyPerUnit: number; unit: string; price: number; basis: string }[];
  price: number;
  priceRange: [number, number];
  priceBasis: string;
  priceDp?: string; // cited datapoint behind the selling price, when one exists
  priceKind: 'commodity benchmark' | 'wholesale' | 'producer (ex-works)' | 'retail' | 'regulated tariff' | 'contract (PPA/WPA)';
  salesFraction: number;
  labourRef: LabourLine[];
  labourScaleExponent: number;
  maintenancePct: number;
  insurancePct: number;
  adminPctOfLabour: number;
  licencesAnnual: number;
  marketingPctRevenue: number;
  workingCapitalPct: number;
  startupPct: number;
  salvagePct: number;
  vatMode: 'recoverable' | 'nonRecoverable';
  hazardous: boolean;
  /** Special income-tax regime: petroleum (EPSA, 55%) or LNG (standard rate, flagged for verification). */
  taxRegime?: 'petroleum' | 'lng';
  technologies: Technology[];
  pfd: { nodes: PfdNode[]; edges: PfdEdge[]; diagramType: 'PFD' | 'Operational workflow' };
  materialBalanceNote: string;
  energyNote: string;
  wastes: string[];
  environment: string[];
  safety: string[];
  integration: string[];
  marketNotes: { demand: string; competitors: string; customers: string; channels: string; importExport: string; seasonality: string; risks: string };
  preferredLocations: string[];
  enabledPages: { pfd: boolean; layout: boolean; renewable: boolean; engineering: boolean };
  aiGenerated?: { at: string; baseTemplateId: string; rationale: string };
  /** Built offline by the user from a base industry with their own price, capacity, equipment and material figures. */
  userDefined?: { at: string; baseTemplateId: string };
}

// Peters, Timmerhaus & West (2003), Table 6-9 ratio factors as fractions of delivered equipment cost E.
export const FACTOR_PRESETS: Record<string, CapexFactors & { label: string }> = {
  fluid: { label: 'Fluid processing plant (Peters et al. 2003)', installation: 0.47, instrumentation: 0.36, piping: 0.68, electrical: 0.11, buildings: 0.18, yard: 0.1, serviceFacilities: 0.7, engineering: 0.33, construction: 0.41, legal: 0.04, contractorFee: 0.22, contingency: 0.44 },
  solidFluid: { label: 'Solid–fluid processing plant (Peters et al. 2003)', installation: 0.39, instrumentation: 0.26, piping: 0.31, electrical: 0.1, buildings: 0.29, yard: 0.12, serviceFacilities: 0.55, engineering: 0.32, construction: 0.34, legal: 0.04, contractorFee: 0.19, contingency: 0.37 },
  solid: { label: 'Solid processing plant (Peters et al. 2003)', installation: 0.45, instrumentation: 0.18, piping: 0.16, electrical: 0.1, buildings: 0.25, yard: 0.15, serviceFacilities: 0.4, engineering: 0.33, construction: 0.39, legal: 0.04, contractorFee: 0.17, contingency: 0.35 },
  installedProcess: { label: 'Installed-cost (EPC) basis: owner’s costs, site works and contingency only', installation: 0, instrumentation: 0, piping: 0, electrical: 0, buildings: 0.02, yard: 0.02, serviceFacilities: 0.03, engineering: 0.04, construction: 0, legal: 0.01, contractorFee: 0, contingency: 0.1 },
  installedEnergy: { label: 'Installed-cost basis, EPC renewable plant', installation: 0, instrumentation: 0, piping: 0, electrical: 0, buildings: 0.005, yard: 0.01, serviceFacilities: 0, engineering: 0.02, construction: 0, legal: 0.015, contractorFee: 0, contingency: 0.05 },
  light: { label: 'Light manufacturing / food (reduced Peters solid factors)', installation: 0.3, instrumentation: 0.1, piping: 0.1, electrical: 0.12, buildings: 0.35, yard: 0.08, serviceFacilities: 0.2, engineering: 0.12, construction: 0.15, legal: 0.03, contractorFee: 0.08, contingency: 0.15 },
  commercial: { label: 'Commercial fit-out (design, permits, contingency)', installation: 0.05, instrumentation: 0, piping: 0, electrical: 0.05, buildings: 0, yard: 0, serviceFacilities: 0, engineering: 0.06, construction: 0, legal: 0.03, contractorFee: 0, contingency: 0.1 },
};

const L = (role: string, count: number, monthlySalary: number, omani: boolean): LabourLine => ({ role, count, monthlySalary, omani });

const SAL_NOTE = 'Salaries are engineering estimates for Oman (Omani minimum wage OMR 325/month applies); verify with NCSI wage statistics and recruiter quotes.';
export const SALARY_NOTE = SAL_NOTE;

export const TEMPLATES: Template[] = [
  {
    id: 'green_ammonia', name: 'Green ammonia plant (electrolysis + Haber–Bosch)', nameAr: 'مصنع الأمونيا الخضراء', sector: 'Chemicals – green hydrogen derivatives', kind: 'process',
    keywords: ['ammonia', 'green ammonia', 'hydrogen', 'green hydrogen', 'electrolysis', 'haber', 'nh3', 'e-fuel', 'أمونيا', 'هيدروجين'],
    unit: 't', unitLong: 'tonnes NH₃', capacityRef: 100000, capacityRange: [10000, 1200000], operatingHours: 8000, utilisation: 0.9, rampUp: [0.6, 0.85], constructionYears: 3, capexPhasing: [0.25, 0.45, 0.3], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 154_000_000, scaleExponent: 0.85, importedEquipmentShare: 0.9,
    equipmentList: ['PEM/alkaline electrolyser stacks & balance of plant (~115 MW at 100% load)', 'Air separation unit (N₂, ~230 t/d)', 'H₂ buffer storage', 'Syngas compressors', 'Haber–Bosch converter & loop', 'Refrigeration & NH₃ condensation', 'Refrigerated NH₃ storage tanks', 'Water demineralisation (RO + EDI)', 'Cooling system'],
    costBasisNote: 'Installed cost ≈ USD 400 M for 100 kt/yr: electrolysis ~115 MW × ~USD 2,000/kW installed (IEA Global Hydrogen Review 2024 range) plus ~USD 150 M for ASU, synthesis loop, storage. Scaled with exponent 0.85 (modular electrolysers scale almost linearly). Engineering estimate – AACE Class 5.',
    landAreaRef: 120000, landScaleExponent: 0.7, landClass: 'heavy',
    rawMaterials: [],
    electricityKwhPerUnit: 9835, electricityTariff: 'ppa',
    waterM3PerUnit: 3.2, waterPriceOverride: { value: 0.217, basis: 'Bulk desalinated water: OPWP 2025 BST fixed 0.124 + average variable 0.093 OMR/m³ (official, derived).' },
    gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 3, packagingPerUnit: 0, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [{ name: 'Oxygen (vented unless sold)', qtyPerUnit: 1.41, unit: 't', price: 0, basis: 'Stoichiometric O₂ from electrolysis (8 kg O₂/kg H₂); no market assumed.' }],
    price: 288, priceRange: [150, 400], priceBasis: 'Green ammonia offtake estimate ≈ USD 750/t (OMR 288/t). Grey ammonia Middle East benchmark is lower (≈ USD 300–450/t); green premium depends on EU/Asian contracts. AI/engineering estimate – verify with offtake term sheets.', priceKind: 'contract (PPA/WPA)', salesFraction: 1,
    labourRef: [L('Plant manager', 1, 4000, true), L('Process & electrical engineers', 10, 1600, true), L('Shift operators', 30, 650, true), L('Maintenance technicians', 14, 550, false), L('HSE & lab', 5, 900, true), L('Admin & commercial', 8, 800, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.025, insurancePct: 0.008, adminPctOfLabour: 0.25, licencesAnnual: 60000, marketingPctRevenue: 0.01,
    workingCapitalPct: 0.05, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Alkaline electrolysis + Haber–Bosch', trl: 9, selected: true, pros: 'Mature, lowest stack cost', cons: 'Limited load-following' },
      { name: 'PEM electrolysis + Haber–Bosch', trl: 8, pros: 'Fast ramping for solar/wind', cons: 'Higher capex, iridium' },
      { name: 'Solid-oxide electrolysis (SOEC)', trl: 6, pros: 'Lower kWh/kg with heat integration', cons: 'Durability, early stage' },
      { name: 'Grey/blue ammonia (SMR + CCS)', trl: 9, pros: 'Low cost where gas is cheap', cons: 'Not green; gas allocation needed' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'pw', label: 'Renewable power (PPA)', symbol: 'pv', col: 0, row: 0 },
      { id: 'sw', label: 'Desalinated water', symbol: 'feed', col: 0, row: 1 },
      { id: 'air', label: 'Air intake', symbol: 'feed', col: 0, row: 2 },
      { id: 'demin', label: 'Demineralisation (RO/EDI)', symbol: 'membrane', col: 1, row: 1, equipment: 'M-101' },
      { id: 'el', label: 'Electrolyser', symbol: 'electrolyser', col: 2, row: 1, equipment: 'EL-101' },
      { id: 'asu', label: 'Air separation unit', symbol: 'column', col: 2, row: 2, equipment: 'C-201' },
      { id: 'h2s', label: 'H₂ buffer storage', symbol: 'tank', col: 3, row: 1, equipment: 'TK-102' },
      { id: 'comp', label: 'Syngas compressor', symbol: 'compressor', col: 4, row: 1, equipment: 'K-301' },
      { id: 'hb', label: 'Haber–Bosch converter', symbol: 'reactor', col: 5, row: 1, equipment: 'R-301' },
      { id: 'cond', label: 'Refrigeration / condenser', symbol: 'hx', col: 6, row: 1, equipment: 'E-302' },
      { id: 'sep', label: 'NH₃ separator', symbol: 'separator', col: 6, row: 2, equipment: 'V-303' },
      { id: 'st', label: 'Refrigerated NH₃ storage', symbol: 'tank', col: 7, row: 1, equipment: 'TK-401' },
      { id: 'exp', label: 'Export jetty / ship', symbol: 'product', col: 8, row: 1 },
      { id: 'o2', label: 'O₂ vent / sale', symbol: 'waste', col: 3, row: 0 },
      { id: 'brine', label: 'Reject brine', symbol: 'waste', col: 1, row: 2 },
    ], edges: [
      { from: 'sw', to: 'demin', kind: 'material' }, { from: 'demin', to: 'el', kind: 'material' }, { from: 'demin', to: 'brine', kind: 'waste' },
      { from: 'pw', to: 'el', kind: 'energy' }, { from: 'el', to: 'h2s', kind: 'material' }, { from: 'el', to: 'o2', kind: 'waste' },
      { from: 'air', to: 'asu', kind: 'material' }, { from: 'asu', to: 'comp', kind: 'material', label: 'N₂' }, { from: 'h2s', to: 'comp', kind: 'material', label: 'H₂' },
      { from: 'comp', to: 'hb', kind: 'material' }, { from: 'hb', to: 'cond', kind: 'material' }, { from: 'cond', to: 'sep', kind: 'material' },
      { from: 'sep', to: 'comp', kind: 'material', label: 'Recycle' }, { from: 'sep', to: 'st', kind: 'material', label: 'Liquid NH₃' }, { from: 'st', to: 'exp', kind: 'material' },
    ] },
    materialBalanceNote: 'N₂ + 3H₂ → 2NH₃. Per tonne NH₃: 0.1776 t H₂ and 0.8224 t N₂ (stoichiometric, exact). Electrolysis water 9 kg/kg H₂ ⇒ 1.6 m³/t; with demineralisation reject ≈ 3.2 m³/t feed.',
    energyNote: 'Electrolysis ≈ 52 kWh/kg H₂ (system, IEA range 50–55) ⇒ 9,235 kWh/t NH₃; ASU + synthesis + refrigeration ≈ 600 kWh/t. Total ≈ 9,835 kWh/t. HB reaction is exothermic (ΔH ≈ −46 kJ/mol NH₃) – heat recoverable for steam/ASU.',
    wastes: ['Reject brine from water treatment', 'Vented oxygen', 'Spent catalyst (iron-based, periodic)'],
    environment: ['Near-zero CO₂ when supplied by renewables', 'Ammonia slip and leak monitoring', 'Brine discharge permit (Environment Authority)'],
    safety: ['Ammonia toxicity – emergency response & buffer zones', 'Hydrogen flammability – ATEX zoning, detection', 'High-pressure synthesis loop (150–250 bar)', 'Requires HAZOP and qualified engineering review before detailed design'],
    integration: ['Use HB reaction heat for ASU/steam', 'Sell oxygen to nearby industry or hospitals', 'Co-locate with Hydrom land blocks and solar/wind'],
    marketNotes: { demand: 'Export-oriented: ammonia as hydrogen carrier and fertiliser feed; EU (H2Global, RFNBO) and East Asian co-firing demand.', competitors: 'GCC green ammonia projects (NEOM, Duqm/Hydrom awardees), Australia, Chile.', customers: 'Fertiliser producers, utilities (co-firing), shipping fuel.', channels: 'Long-term offtake contracts, export via Duqm/Sohar/Salalah ports.', importExport: 'Oman already exports grey ammonia/urea (Sur, Sohar).', seasonality: 'Solar/wind seasonality affects production unless firmed by storage/grid.', risks: 'Offtake price uncertainty, electrolyser capex and performance, certification of renewable origin.' },
    preferredLocations: ['duqm', 'salalah_fz', 'sohar_fz', 'sur'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'pp_plant', name: 'Polypropylene polymerisation plant', nameAr: 'مصنع البولي بروبيلين', sector: 'Polymers – petrochemicals', kind: 'process',
    keywords: ['polypropylene', 'pp', 'polymer', 'polymerisation', 'polymerization', 'propylene', 'resin', 'petrochemical', 'بولي بروبيلين', 'بوليمر'],
    unit: 't', unitLong: 'tonnes PP', capacityRef: 300000, capacityRange: [50000, 600000], operatingHours: 8000, utilisation: 0.9, rampUp: [0.7, 0.9], constructionYears: 3, capexPhasing: [0.2, 0.45, 0.35], lifetime: 25,
    capexBasis: 'factorial', factorPreset: 'fluid', equipmentCostRef: 28_800_000, scaleExponent: 0.6, importedEquipmentShare: 0.85,
    equipmentList: ['Propylene purification beds', 'Loop / gas-phase reactors', 'Catalyst preparation', 'Flash & degassing vessels', 'Recycle compressors', 'Extruder/pelletiser', 'Blending & bagging silos', 'Cooling towers, N₂ system'],
    costBasisNote: 'Delivered equipment ≈ USD 75 M for 300 kt/yr; with fluid-plant ratio factors (Peters et al.) FCI ≈ USD 375 M, within the range reported for world-scale PP lines. Six-tenths rule for scaling. Engineering estimate – AACE Class 5.',
    landAreaRef: 150000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [
      { name: 'Propylene (polymer grade)', qtyPerUnit: 1.005, unit: 't', price: 327, importedShare: 0, basis: 'Middle East propylene ≈ USD 850/t (estimate; local supply from OQ Sohar). Verify with supplier.' },
      { name: 'Catalyst, co-catalyst & additives', qtyPerUnit: 1, unit: 'per t', price: 6, importedShare: 1, basis: 'Ziegler–Natta catalyst + stabilisers ≈ USD 15/t PP (estimate).' },
    ],
    electricityKwhPerUnit: 350, electricityTariff: 'crt', waterM3PerUnit: 1.5, gasMMBtuPerUnit: 1.0, fuelLPerUnit: 0, consumablesPerUnit: 2, packagingPerUnit: 4, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [],
    price: 404, priceRange: [340, 480], priceBasis: 'PP homopolymer Middle East export ≈ USD 1,050/t (OMR 404/t). Commodity benchmark; producer netback after freight is lower. Estimate – verify with ICIS/Platts subscription data.', priceKind: 'commodity benchmark', salesFraction: 0.97,
    labourRef: [L('Plant manager', 1, 4500, true), L('Engineers', 18, 1600, true), L('Shift operators', 60, 650, true), L('Maintenance', 30, 550, false), L('Lab & QC', 10, 800, true), L('Admin, logistics & sales', 20, 800, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.02, insurancePct: 0.007, adminPctOfLabour: 0.3, licencesAnnual: 80000, marketingPctRevenue: 0.015,
    workingCapitalPct: 0.15, startupPct: 0.04, salvagePct: 0.05, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Spheripol (loop + gas phase)', trl: 9, selected: true, pros: 'Broad grade slate', cons: 'Licence fee' },
      { name: 'Gas-phase (Unipol/Novolen)', trl: 9, pros: 'Simpler, fewer vessels', cons: 'Fewer specialty grades' },
      { name: 'Bulk loop only', trl: 9, pros: 'Lower capex', cons: 'Limited copolymers' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'c3', label: 'Propylene feed', symbol: 'feed', col: 0, row: 1 },
      { id: 'pur', label: 'Feed purification', symbol: 'column', col: 1, row: 1, equipment: 'V-101' },
      { id: 'cat', label: 'Catalyst preparation', symbol: 'mixer', col: 1, row: 0, equipment: 'M-102' },
      { id: 'r1', label: 'Loop reactor', symbol: 'reactor', col: 2, row: 1, equipment: 'R-201' },
      { id: 'r2', label: 'Gas-phase reactor', symbol: 'reactor', col: 3, row: 1, equipment: 'R-202' },
      { id: 'fl', label: 'Flash / degassing', symbol: 'separator', col: 4, row: 1, equipment: 'V-301' },
      { id: 'rc', label: 'Recycle compressor', symbol: 'compressor', col: 4, row: 2, equipment: 'K-301' },
      { id: 'ex', label: 'Extruder / pelletiser', symbol: 'extruder', col: 5, row: 1, equipment: 'X-401' },
      { id: 'silo', label: 'Blending silos', symbol: 'silo', col: 6, row: 1, equipment: 'S-501' },
      { id: 'bag', label: 'Bagging & palletising', symbol: 'package', col: 7, row: 1 },
      { id: 'prod', label: 'PP pellets to market', symbol: 'product', col: 8, row: 1 },
      { id: 'add', label: 'Additives', symbol: 'feed', col: 5, row: 0 },
      { id: 'cw', label: 'Cooling water / steam', symbol: 'utility', col: 2, row: 2 },
      { id: 'vent', label: 'Flare / vent recovery', symbol: 'waste', col: 5, row: 2 },
    ], edges: [
      { from: 'c3', to: 'pur' }, { from: 'pur', to: 'r1' }, { from: 'cat', to: 'r1' }, { from: 'r1', to: 'r2' }, { from: 'r2', to: 'fl' },
      { from: 'fl', to: 'rc', label: 'Unreacted C₃' }, { from: 'rc', to: 'r1', label: 'Recycle' }, { from: 'fl', to: 'ex', label: 'Powder' }, { from: 'add', to: 'ex' },
      { from: 'ex', to: 'silo' }, { from: 'silo', to: 'bag' }, { from: 'bag', to: 'prod' }, { from: 'cw', to: 'r1', kind: 'utility' }, { from: 'fl', to: 'vent', kind: 'waste' },
    ] },
    materialBalanceNote: 'Propylene conversion per pass in loop ≈ 50–60%, overall ≥ 99.5% with recycle; 1.005 t propylene per t PP (losses to flare/purge).',
    energyNote: 'Electricity ≈ 350 kWh/t (extrusion and compressors dominate); steam ≈ 1 MMBtu/t from gas; polymerisation is exothermic (≈ −2.0 MJ/kg) removed by cooling water.',
    wastes: ['Purge/vent gas to flare', 'Off-spec polymer (recyclable)', 'Spent catalyst residues'],
    environment: ['VOC emissions from degassing', 'Flaring', 'Cooling water blowdown'],
    safety: ['Flammable hydrocarbons – area classification', 'Pyrophoric co-catalyst (TEAL) handling', 'Dust explosion risk in powder handling'],
    integration: ['Co-locate with OQ propylene supply in Sohar', 'Heat recovery from reactor cooling'],
    marketNotes: { demand: 'PP demand driven by packaging, automotive, construction in GCC, India, East Africa.', competitors: 'OQ (Liwa Plastics) in Sohar, SABIC, Borouge.', customers: 'Converters (film, injection moulding, fibres).', channels: 'Export via Sohar port; domestic converters.', importExport: 'Oman is a net exporter of polyolefins since Liwa Plastics start-up.', seasonality: 'Low', risks: 'Margin cycles (spread PP–propylene), feedstock security, oversupply from new Asian capacity.' },
    preferredLocations: ['sohar_fz', 'duqm', 'sohar_ic'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'hdpe_pipe', name: 'HDPE pipe & plastics conversion plant', nameAr: 'مصنع أنابيب البولي إيثيلين', sector: 'Polymers – plastics conversion', kind: 'process',
    keywords: ['hdpe', 'pipe', 'pipes', 'plastic', 'plastics', 'extrusion', 'polyethylene', 'pvc', 'conversion', 'أنابيب', 'بلاستيك'],
    unit: 't', unitLong: 'tonnes pipe', capacityRef: 20000, capacityRange: [2000, 60000], operatingHours: 7200, utilisation: 0.8, rampUp: [0.6, 0.85], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 2_300_000, scaleExponent: 0.65, importedEquipmentShare: 0.95,
    equipmentList: ['4 × single-screw extrusion lines (20–1,200 mm)', 'Gravimetric dosing & masterbatch feeders', 'Vacuum sizing & cooling tanks', 'Haul-off, cutters, coilers', 'Resin silos & conveying', 'QC lab (pressure test, MFI)', 'Chillers & cooling tower'],
    costBasisNote: 'Delivered equipment ≈ USD 6 M for 20 kt/yr (4 lines + auxiliaries); light-manufacturing factors (reduced Peters solid-plant ratios, since extrusion lines arrive skid-mounted). Engineering estimate – verify with extrusion-line vendor quotations.',
    landAreaRef: 15000, landScaleExponent: 0.6, landClass: 'medium',
    rawMaterials: [
      { name: 'HDPE PE100 resin', qtyPerUnit: 1.02, unit: 't', price: 404, importedShare: 0, basis: 'PE100 resin ≈ USD 1,050/t delivered (estimate; OQ Sohar is a local producer). 2% scrap/regrind loss.' },
      { name: 'Black masterbatch', qtyPerUnit: 0.025, unit: 't', price: 900, importedShare: 0.5, basis: 'Carbon black masterbatch ≈ USD 2,300/t (estimate).' },
    ],
    electricityKwhPerUnit: 600, electricityTariff: 'crt', waterM3PerUnit: 1, gasMMBtuPerUnit: 0, fuelLPerUnit: 1, consumablesPerUnit: 3, packagingPerUnit: 5, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [],
    price: 600, priceRange: [480, 720], priceBasis: 'HDPE pressure pipe ex-works ≈ OMR 600/t (≈ USD 1,560/t). Producer price estimate; project tender prices vary by diameter and SDR. Verify with distributor quotes.', priceKind: 'producer (ex-works)', salesFraction: 0.9,
    labourRef: [L('General manager', 1, 2500, true), L('Production engineers', 3, 1300, true), L('Machine operators', 24, 450, false), L('Omani operators/QC', 10, 500, true), L('Maintenance', 4, 500, false), L('Sales & admin', 6, 800, true)], labourScaleExponent: 0.4,
    maintenancePct: 0.03, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 8000, marketingPctRevenue: 0.03,
    workingCapitalPct: 0.2, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Single-screw HDPE extrusion', trl: 9, selected: true, pros: 'Standard for PE100 pipes', cons: '—' },
      { name: 'Twin-screw PVC extrusion', trl: 9, pros: 'Adds PVC product line', cons: 'Different resin supply (imported)' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'resin', label: 'Resin bulk delivery', symbol: 'truck', col: 0, row: 1 }, { id: 'silo', label: 'Resin silos', symbol: 'silo', col: 1, row: 1, equipment: 'S-101' },
      { id: 'mb', label: 'Masterbatch', symbol: 'feed', col: 1, row: 0 }, { id: 'dos', label: 'Gravimetric dosing', symbol: 'mixer', col: 2, row: 1, equipment: 'M-201' },
      { id: 'ext', label: 'Extruder', symbol: 'extruder', col: 3, row: 1, equipment: 'X-301' }, { id: 'vac', label: 'Vacuum sizing tank', symbol: 'cooler', col: 4, row: 1, equipment: 'T-302' },
      { id: 'cool', label: 'Spray cooling', symbol: 'cooler', col: 5, row: 1, equipment: 'T-303' }, { id: 'cut', label: 'Haul-off & cutter', symbol: 'press', col: 6, row: 1 },
      { id: 'qc', label: 'QC testing', symbol: 'process', col: 6, row: 2 }, { id: 'yard', label: 'Pipe yard storage', symbol: 'storage', col: 7, row: 1 }, { id: 'cust', label: 'Customers', symbol: 'customer', col: 8, row: 1 },
      { id: 'chill', label: 'Chiller / cooling tower', symbol: 'utility', col: 4, row: 2 }, { id: 'scrap', label: 'Scrap → granulator → regrind', symbol: 'crusher', col: 5, row: 0 },
    ], edges: [
      { from: 'resin', to: 'silo' }, { from: 'silo', to: 'dos' }, { from: 'mb', to: 'dos' }, { from: 'dos', to: 'ext' }, { from: 'ext', to: 'vac' }, { from: 'vac', to: 'cool' },
      { from: 'cool', to: 'cut' }, { from: 'cut', to: 'qc' }, { from: 'cut', to: 'yard' }, { from: 'yard', to: 'cust' }, { from: 'chill', to: 'vac', kind: 'utility' }, { from: 'cut', to: 'scrap', kind: 'waste' }, { from: 'scrap', to: 'dos', label: 'Regrind' },
    ] },
    materialBalanceNote: '1.045 t inputs (resin + masterbatch) per t pipe; ~2% scrap recycled as regrind, ~0.5% unrecoverable.',
    energyNote: 'Specific energy ≈ 0.45–0.6 kWh/kg for extrusion incl. chillers and auxiliaries.',
    wastes: ['Start-up purge and scrap (regrind)', 'Cooling water blowdown'], environment: ['Low emissions; noise from granulators'], safety: ['Hot melt burns', 'Heavy pipe handling'],
    integration: ['Solar rooftop for daytime load', 'Regrind recycling loop'],
    marketNotes: { demand: 'Water networks (Nama), irrigation, oil & gas gathering lines, telecom ducts.', competitors: 'Existing Omani and GCC pipe makers; imports from UAE/Saudi.', customers: 'Contractors, Nama Water Services, farms.', channels: 'Tenders, distributors.', importExport: 'Import substitution plus GCC re-export.', seasonality: 'Project-driven', risks: 'Tender price competition, resin price pass-through lag.' },
    preferredLocations: ['sohar_ic', 'rusayl', 'sohar_fz', 'khazaen'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'solar_pv', name: 'Solar PV plant supplying industrial/commercial offtakers', nameAr: 'محطة طاقة شمسية', sector: 'Renewable energy', kind: 'energy',
    keywords: ['solar', 'pv', 'photovoltaic', 'solar farm', 'solar park', 'renewable', 'ipp', 'power plant', 'طاقة شمسية', 'شمسي'],
    unit: 'MWh', unitLong: 'MWh/yr exported', capacityRef: 37000, capacityRange: [500, 2000000], pvMWpRef: 20, operatingHours: 8760, utilisation: 1, rampUp: [], constructionYears: 1, capexPhasing: [1], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedEnergy', equipmentCostRef: 5_314_000, scaleExponent: 0.95, importedEquipmentShare: 0.9,
    equipmentList: ['Bifacial PV modules', 'Single-axis trackers (optional) / fixed racking', 'String/central inverters', 'MV transformers & 132 kV substation', 'SCADA', 'Module cleaning system'],
    costBasisNote: 'Installed cost USD 691/kW (IRENA 2024 global weighted average for utility PV; Ibri II in Oman cost ≈ USD 800–844 per kWac in 2019–21) × 20 MWp × 0.3845 OMR/USD. GCC mega-projects report lower costs; override when a quotation exists. Capacity (MWh) = MWp × location PV yield (PVGIS/OPWP data).',
    landAreaRef: 340_000, landScaleExponent: 1, landClass: 'clean',
    rawMaterials: [], electricityKwhPerUnit: 0, electricityTariff: 'nonres', waterM3PerUnit: 0.02, waterPriceOverride: { value: 1.32, basis: 'Module cleaning water (tankered or network).' }, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'local',
    byProducts: [],
    price: 25, priceRange: [10, 25], priceBasis: 'Private-wire / sleeved PPA priced at the avoided APSR non-residential tariff of 25 bz/kWh = OMR 25/MWh (official tariff, 2025 regulation). For a utility IPP selling to Nama PWP, override with the tender tariff (GCC awards ≈ USD 13–30/MWh, i.e. OMR 5–12/MWh – estimate).', priceKind: 'regulated tariff', salesFraction: 1,
    labourRef: [L('Plant manager', 1, 2500, true), L('Electrical technicians', 3, 600, true), L('Cleaning & security crew', 4, 250, false)], labourScaleExponent: 0.3,
    maintenancePct: 0.016, insurancePct: 0.003, adminPctOfLabour: 0.2, licencesAnnual: 20000, marketingPctRevenue: 0,
    workingCapitalPct: 0.01, startupPct: 0.01, salvagePct: 0, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Bifacial modules + single-axis trackers', trl: 9, selected: true, pros: '+15–25% yield vs fixed', cons: 'Higher O&M, sand ingress' },
      { name: 'Fixed-tilt monofacial', trl: 9, pros: 'Lowest capex', cons: 'Lower yield' },
      { name: 'PV + battery storage (4 h)', trl: 9, pros: 'Evening peak supply', cons: 'Higher capex' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'sun', label: 'Solar resource', symbol: 'feed', col: 0, row: 1 }, { id: 'pv', label: 'PV arrays (DC)', symbol: 'pv', col: 1, row: 1 },
      { id: 'inv', label: 'Inverters (DC→AC)', symbol: 'inverter', col: 2, row: 1 }, { id: 'tx', label: 'MV/HV transformer', symbol: 'utility', col: 3, row: 1 },
      { id: 'sub', label: '132 kV substation', symbol: 'grid', col: 4, row: 1 }, { id: 'grid', label: 'OETC grid / offtaker', symbol: 'customer', col: 5, row: 1 },
      { id: 'bess', label: 'Battery storage (optional)', symbol: 'storage', col: 3, row: 2 }, { id: 'clean', label: 'Cleaning water', symbol: 'feed', col: 1, row: 0 },
    ], edges: [
      { from: 'sun', to: 'pv', kind: 'energy' }, { from: 'pv', to: 'inv', kind: 'energy' }, { from: 'inv', to: 'tx', kind: 'energy' }, { from: 'tx', to: 'sub', kind: 'energy' }, { from: 'sub', to: 'grid', kind: 'energy' },
      { from: 'inv', to: 'bess', kind: 'energy' }, { from: 'bess', to: 'tx', kind: 'energy' }, { from: 'clean', to: 'pv', kind: 'utility' },
    ] },
    materialBalanceNote: 'Energy balance: E = MWp × specific yield (kWh/kWp/yr). Specific yield already includes temperature, soiling and inverter losses (PVGIS 14% system loss).',
    energyNote: 'Capacity factor = yield / 8,760 h ≈ 20–22% for fixed-tilt in Oman.',
    wastes: ['End-of-life modules (recycling)'], environment: ['Land use ≈ 1.5–2 ha/MWp', 'Avoided grid CO₂ emissions'], safety: ['HV electrical safety', 'Heat stress for O&M staff'],
    integration: ['Hybrid with wind and storage', 'Supply green H₂ / desalination loads'],
    marketNotes: { demand: 'Oman targets 30% renewables by 2030 (Vision 2040 energy strategy); OPWP procures via tenders.', competitors: 'International developers (ACWA, Masdar, EDF, etc.).', customers: 'Nama PWP (single buyer), large industrial self-generators.', channels: 'Competitive IPP tenders, direct PPAs.', importExport: 'Electricity is not traded; equipment imported.', seasonality: 'Summer higher irradiance but heat losses; Khareef in Dhofar.', risks: 'Tariff competition, curtailment, dust/soiling.' },
    preferredLocations: ['ibri', 'mazunah', 'duqm', 'nizwa'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'swro', name: 'Seawater reverse-osmosis desalination plant (IWP)', nameAr: 'محطة تحلية مياه البحر', sector: 'Water treatment & desalination', kind: 'water',
    keywords: ['desalination', 'water', 'reverse osmosis', 'ro', 'swro', 'water treatment', 'iwp', 'تحلية', 'مياه'],
    unit: 'm³', unitLong: 'm³ potable water', capacityRef: 7_300_000, capacityRange: [100_000, 100_000_000], operatingHours: 8400, utilisation: 0.92, rampUp: [0.9], constructionYears: 2, capexPhasing: [0.5, 0.5], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 7_690_000, scaleExponent: 0.8, importedEquipmentShare: 0.85,
    equipmentList: ['Seawater intake & screens', 'DAF / UF pre-treatment', 'High-pressure pumps + energy recovery devices', 'RO trains', 'Remineralisation (lime/CO₂)', 'Product storage & pumping', 'Brine outfall'],
    costBasisNote: 'Installed (EPC) cost ≈ USD 1,000 per m³/day × 20,000 m³/day (published SWRO range USD 800–1,500 per m³/day). Engineering estimate.',
    landAreaRef: 25000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [], electricityKwhPerUnit: 3.8, electricityTariff: 'crt', waterM3PerUnit: 0, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0.02, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'local',
    byProducts: [],
    price: 0.217, priceRange: [0.18, 0.3], priceBasis: 'Derived from OPWP 2025 Bulk Supply Tariff (fixed 0.124 + average variable 0.093 OMR/m³). IWP contract tariffs are negotiated; use as order-of-magnitude.', priceKind: 'regulated tariff', salesFraction: 1,
    labourRef: [L('Plant manager', 1, 2800, true), L('Process engineers', 3, 1400, true), L('Operators', 16, 550, true), L('Maintenance', 8, 500, false), L('Lab', 3, 700, true)], labourScaleExponent: 0.3,
    maintenancePct: 0.025, insurancePct: 0.005, adminPctOfLabour: 0.2, licencesAnnual: 15000, marketingPctRevenue: 0,
    workingCapitalPct: 0.03, startupPct: 0.02, salvagePct: 0.03, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'SWRO with isobaric energy recovery', trl: 9, selected: true, pros: '3–4 kWh/m³', cons: 'Membrane fouling (algal blooms)' },
      { name: 'Multi-effect distillation (MED)', trl: 9, pros: 'Tolerates poor feed', cons: 'Needs low-grade heat' },
      { name: 'Brackish-water RO (inland wells)', trl: 9, pros: '1–1.5 kWh/m³', cons: 'Aquifer depletion, brine disposal' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'sea', label: 'Seawater intake', symbol: 'feed', col: 0, row: 1 }, { id: 'scr', label: 'Screens', symbol: 'filter', col: 1, row: 1, equipment: 'F-101' },
      { id: 'uf', label: 'UF pre-treatment', symbol: 'membrane', col: 2, row: 1, equipment: 'M-201' }, { id: 'hpp', label: 'HP pumps + ERD', symbol: 'pump', col: 3, row: 1, equipment: 'P-301' },
      { id: 'ro', label: 'RO trains', symbol: 'membrane', col: 4, row: 1, equipment: 'M-302' }, { id: 'rem', label: 'Remineralisation', symbol: 'mixer', col: 5, row: 1, equipment: 'M-401' },
      { id: 'tank', label: 'Product storage', symbol: 'tank', col: 6, row: 1, equipment: 'TK-501' }, { id: 'net', label: 'Water network', symbol: 'customer', col: 7, row: 1 },
      { id: 'brine', label: 'Brine outfall', symbol: 'waste', col: 4, row: 2 }, { id: 'chem', label: 'Chemicals dosing', symbol: 'utility', col: 2, row: 0 }, { id: 'bw', label: 'Backwash waste', symbol: 'waste', col: 2, row: 2 },
    ], edges: [
      { from: 'sea', to: 'scr' }, { from: 'scr', to: 'uf' }, { from: 'uf', to: 'hpp' }, { from: 'hpp', to: 'ro' }, { from: 'ro', to: 'rem', label: 'Permeate' }, { from: 'rem', to: 'tank' }, { from: 'tank', to: 'net' },
      { from: 'ro', to: 'brine', kind: 'waste', label: 'Brine (via ERD)' }, { from: 'chem', to: 'uf', kind: 'utility' }, { from: 'uf', to: 'bw', kind: 'waste' },
    ] },
    materialBalanceNote: 'Recovery ≈ 42%: 2.38 m³ seawater per m³ permeate; brine ≈ 1.38 m³ at ~65–70 g/L TDS.',
    energyNote: 'Specific energy ≈ 3.8 kWh/m³ incl. intake, pre-treatment and pumping (RO ≈ 2.8–3.2).',
    wastes: ['Hypersaline brine', 'Pre-treatment backwash sludge', 'Spent membranes'], environment: ['Brine dispersion study and outfall permit', 'Marine intake impingement'], safety: ['High-pressure (70 bar) piping', 'Chemical storage (acid, antiscalant, chlorine)'],
    integration: ['Co-locate with solar PV to cut power cost', 'Supply industrial water to adjacent plants'],
    marketNotes: { demand: 'Growing municipal and industrial water demand; OPWP 7-year statement forecasts new IWPs.', competitors: 'International IWP developers.', customers: 'Nama PWP (single buyer), industrial estates.', channels: 'Competitive tenders.', importExport: 'N/A', seasonality: 'Summer peak demand', risks: 'Red tide/algal blooms, tariff competition.' },
    preferredLocations: ['sohar_fz', 'sur', 'duqm', 'salalah_fz'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'greenhouse', name: 'Hydroponic greenhouse (tomatoes/cucumbers)', nameAr: 'بيت محمي للزراعة المائية', sector: 'Agriculture & hydroponics', kind: 'agri',
    keywords: ['greenhouse', 'hydroponic', 'hydroponics', 'vertical farm', 'agriculture', 'vegetables', 'tomato', 'cucumber', 'farm', 'بيت محمي', 'زراعة'],
    unit: 't', unitLong: 'tonnes produce', capacityRef: 1000, capacityRange: [50, 20000], operatingHours: 8760, utilisation: 0.9, rampUp: [0.7], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 1_150_000, scaleExponent: 0.9, importedEquipmentShare: 0.8,
    equipmentList: ['Polycarbonate/film greenhouse structure (2.5 ha)', 'Fan-and-pad evaporative cooling', 'Hydroponic gutters & substrate', 'Fertigation & climate control', 'Brackish-water RO unit', 'Pack-house & cold room'],
    costBasisNote: 'High-tech greenhouse ≈ USD 120/m² × 25,000 m² for 1,000 t/yr at ~40 kg/m²/yr yield. Engineering estimate – verify with greenhouse EPC quotes.',
    landAreaRef: 35000, landScaleExponent: 1, landClass: 'agri',
    rawMaterials: [
      { name: 'Nutrients & fertilisers', qtyPerUnit: 1, unit: 'per t', price: 40, importedShare: 0.6, basis: 'Estimate OMR 40/t produce.' },
      { name: 'Seeds, substrate & crop protection', qtyPerUnit: 1, unit: 'per t', price: 25, importedShare: 0.8, basis: 'Estimate OMR 25/t produce.' },
    ],
    electricityKwhPerUnit: 3750, electricityTariff: 'agri', waterM3PerUnit: 40, waterPriceOverride: { value: 0.5, basis: 'Own brackish-water RO ≈ OMR 0.5/m³ (estimate) – cheaper than network water at 1.32.' },
    gasMMBtuPerUnit: 0, fuelLPerUnit: 2, consumablesPerUnit: 10, packagingPerUnit: 30, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [],
    price: 400, priceRange: [250, 650], priceBasis: 'Wholesale tomatoes/cucumbers ≈ OMR 0.40/kg average (estimate; strong seasonality, summer prices higher). Verify with Central Market (Mawaleh) price data.', priceKind: 'wholesale', salesFraction: 0.92,
    labourRef: [L('Farm manager (agronomist)', 1, 1500, true), L('Omani supervisors', 2, 600, true), L('Farm workers', 18, 180, false), L('Pack-house staff', 5, 200, false)], labourScaleExponent: 0.7,
    maintenancePct: 0.03, insurancePct: 0.005, adminPctOfLabour: 0.15, licencesAnnual: 2000, marketingPctRevenue: 0.05,
    workingCapitalPct: 0.1, startupPct: 0.02, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Fan-and-pad greenhouse + hydroponics', trl: 9, selected: true, pros: 'Proven in GCC', cons: 'High water use for cooling' },
      { name: 'Closed greenhouse with chillers', trl: 8, pros: 'Low water use, higher yield', cons: 'High capex & electricity' },
      { name: 'Indoor vertical farm (LED)', trl: 8, pros: 'Leafy greens, no climate exposure', cons: 'Very high electricity' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'well', label: 'Brackish well', symbol: 'feed', col: 0, row: 1 }, { id: 'ro', label: 'RO unit', symbol: 'membrane', col: 1, row: 1 },
      { id: 'fert', label: 'Fertigation tanks', symbol: 'mixer', col: 2, row: 1 }, { id: 'gh', label: 'Greenhouse (hydroponic)', symbol: 'greenhouse', col: 3, row: 1 },
      { id: 'cool', label: 'Fan & pad cooling', symbol: 'cooler', col: 3, row: 0 }, { id: 'pack', label: 'Pack-house', symbol: 'package', col: 4, row: 1 },
      { id: 'cold', label: 'Cold room', symbol: 'storage', col: 5, row: 1 }, { id: 'mkt', label: 'Wholesale market / retail', symbol: 'customer', col: 6, row: 1 },
      { id: 'drain', label: 'Drain water recycling', symbol: 'waste', col: 3, row: 2 }, { id: 'brine', label: 'RO concentrate', symbol: 'waste', col: 1, row: 2 }, { id: 'nut', label: 'Nutrients', symbol: 'feed', col: 2, row: 0 },
    ], edges: [
      { from: 'well', to: 'ro' }, { from: 'ro', to: 'fert' }, { from: 'nut', to: 'fert' }, { from: 'fert', to: 'gh' }, { from: 'cool', to: 'gh', kind: 'utility' }, { from: 'gh', to: 'pack' }, { from: 'pack', to: 'cold' }, { from: 'cold', to: 'mkt' },
      { from: 'gh', to: 'drain', kind: 'waste' }, { from: 'drain', to: 'fert', label: 'Recycle' }, { from: 'ro', to: 'brine', kind: 'waste' },
    ] },
    materialBalanceNote: 'Yield ≈ 40 kg/m²/yr; water ≈ 40 m³/t incl. evaporative cooling (irrigation alone ≈ 15–20 m³/t with drain recycling).',
    energyNote: 'Cooling fans/pumps ≈ 150 kWh/m²/yr ⇒ 3,750 kWh/t at 40 kg/m².',
    wastes: ['RO concentrate', 'Plant residues (compost)'], environment: ['Groundwater abstraction permit (MAFWR)', 'Brine disposal'], safety: ['Heat stress', 'Agrochemical handling'],
    integration: ['Solar PV for daytime cooling load', 'Compost residues'],
    marketNotes: { demand: 'Oman imports a large share of fresh vegetables, especially in summer; food-security policy supports local production.', competitors: 'Imports from UAE/Iran/India; local open-field farms (winter).', customers: 'Hypermarkets, hotels, wholesale market.', channels: 'Direct contracts with retailers, Mawaleh central market.', importExport: 'Import substitution opportunity.', seasonality: 'Strong: summer scarcity raises prices; winter local glut.', risks: 'Price volatility, pests, cooling failure in summer.' },
    preferredLocations: ['nizwa', 'samail', 'khazaen', 'salalah_fz'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'date_processing', name: 'Date processing & date paste plant', nameAr: 'مصنع معالجة التمور', sector: 'Food manufacturing', kind: 'food',
    keywords: ['date', 'dates', 'date paste', 'date syrup', 'food', 'food processing', 'food manufacturing', 'تمور', 'تمر', 'دبس', 'أغذية'],
    unit: 't', unitLong: 'tonnes date paste', capacityRef: 5000, capacityRange: [500, 30000], operatingHours: 4800, utilisation: 0.75, rampUp: [0.6], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 1_150_000, scaleExponent: 0.6, importedEquipmentShare: 0.85,
    equipmentList: ['Receiving & fumigation', 'Washing & sorting line', 'Pitting machines', 'Steam blanching', 'Paste mill & homogeniser', 'Forming & packaging', 'Cold storage (0–5 °C)', 'Boiler'],
    costBasisNote: 'Delivered equipment ≈ USD 3 M for 5,000 t/yr; reduced solid-processing factors appropriate to food plants. Engineering estimate.',
    landAreaRef: 10000, landScaleExponent: 0.6, landClass: 'light',
    rawMaterials: [{ name: 'Dates (processing grade)', qtyPerUnit: 1.3, unit: 't', price: 150, importedShare: 0, basis: 'Local processing-grade dates ≈ OMR 150/t (estimate; varies by variety/season). 1.3 t per t paste (pits ≈ 12%, sorting losses).' }],
    electricityKwhPerUnit: 250, electricityTariff: 'nonres', waterM3PerUnit: 3, gasMMBtuPerUnit: 0, fuelLPerUnit: 15, consumablesPerUnit: 5, packagingPerUnit: 40, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [{ name: 'Date pits', qtyPerUnit: 0.15, unit: 't', price: 30, basis: 'Animal feed / pit coffee; estimate OMR 30/t.' }],
    price: 550, priceRange: [400, 750], priceBasis: 'Bulk date paste ≈ OMR 550/t to bakeries/food manufacturers (estimate). Retail-packed products sell higher. Verify with buyer quotes.', priceKind: 'producer (ex-works)', salesFraction: 0.9,
    labourRef: [L('Plant manager', 1, 1800, true), L('Food technologist / QA', 2, 900, true), L('Line operators', 20, 220, false), L('Omani operators', 8, 400, true), L('Maintenance', 3, 450, false), L('Sales & admin', 5, 700, true)], labourScaleExponent: 0.5,
    maintenancePct: 0.03, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 5000, marketingPctRevenue: 0.04,
    workingCapitalPct: 0.25, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Mechanical pitting + paste milling', trl: 9, selected: true, pros: 'Simple, proven', cons: 'Labour for sorting' },
      { name: 'Date syrup (dibs) extraction + evaporation', trl: 9, pros: 'Higher value product', cons: 'Higher energy' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'farm', label: 'Date farms', symbol: 'truck', col: 0, row: 1 }, { id: 'fum', label: 'Fumigation & receiving', symbol: 'process', col: 1, row: 1 },
      { id: 'wash', label: 'Washing & sorting', symbol: 'filter', col: 2, row: 1 }, { id: 'pit', label: 'Pitting', symbol: 'press', col: 3, row: 1 },
      { id: 'bl', label: 'Steam blanching', symbol: 'hx', col: 4, row: 1 }, { id: 'mill', label: 'Paste mill', symbol: 'crusher', col: 5, row: 1 },
      { id: 'pack', label: 'Packaging', symbol: 'package', col: 6, row: 1 }, { id: 'cold', label: 'Cold store', symbol: 'storage', col: 7, row: 1 }, { id: 'cust', label: 'Food manufacturers / export', symbol: 'customer', col: 8, row: 1 },
      { id: 'pits', label: 'Pits → feed', symbol: 'product', col: 3, row: 2 }, { id: 'rej', label: 'Rejects', symbol: 'waste', col: 2, row: 2 }, { id: 'blr', label: 'Boiler (steam)', symbol: 'furnace', col: 4, row: 0 },
    ], edges: [
      { from: 'farm', to: 'fum' }, { from: 'fum', to: 'wash' }, { from: 'wash', to: 'pit' }, { from: 'pit', to: 'bl' }, { from: 'bl', to: 'mill' }, { from: 'mill', to: 'pack' }, { from: 'pack', to: 'cold' }, { from: 'cold', to: 'cust' },
      { from: 'pit', to: 'pits', label: 'By-product' }, { from: 'wash', to: 'rej', kind: 'waste' }, { from: 'blr', to: 'bl', kind: 'utility' },
    ] },
    materialBalanceNote: '1.30 t dates → 1.00 t paste + 0.15 t pits + 0.10 t rejects + 0.05 t moisture loss.',
    energyNote: 'Electricity ≈ 250 kWh/t incl. cold storage; steam from diesel boiler ≈ 15 L/t.',
    wastes: ['Sorting rejects (compost/feed)', 'Wash water'], environment: ['Wastewater with sugars (BOD) – pre-treatment'], safety: ['Food safety (HACCP, ISO 22000)', 'Fumigant handling (phosphine)'],
    integration: ['Pits to animal feed / activated carbon', 'Solar thermal for blanching water'],
    marketNotes: { demand: 'Oman is a major date producer; much of the harvest is low-value or wasted, creating supply for processing.', competitors: 'Omani and Saudi/UAE date processors.', customers: 'Bakeries, confectionery, food exporters.', channels: 'B2B contracts, export via Sohar/Salalah.', importExport: 'Export opportunity to South Asia and Europe.', seasonality: 'Harvest Jun–Oct; cold storage enables year-round processing.', risks: 'Raw date quality, food-safety certification.' },
    preferredLocations: ['nizwa', 'samail', 'sohar_ic', 'rusayl'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'fish_processing', name: 'Fish processing & freezing plant', nameAr: 'مصنع تجهيز وتجميد الأسماك', sector: 'Fisheries & aquaculture', kind: 'food',
    keywords: ['fish', 'fishery', 'fisheries', 'seafood', 'aquaculture', 'tuna', 'sardine', 'frozen fish', 'أسماك', 'سمك'],
    unit: 't', unitLong: 'tonnes frozen product', capacityRef: 10000, capacityRange: [500, 50000], operatingHours: 5000, utilisation: 0.7, rampUp: [0.6], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 2_000_000, scaleExponent: 0.6, importedEquipmentShare: 0.9,
    equipmentList: ['Ice plant', 'Grading & filleting lines', 'Plate/blast freezers', 'Cold stores (−25 °C)', 'Ammonia refrigeration plant', 'Fishmeal unit (optional)'],
    costBasisNote: 'Delivered equipment ≈ USD 5 M for 10,000 t/yr; light-industry factors. Engineering estimate.',
    landAreaRef: 15000, landScaleExponent: 0.6, landClass: 'light',
    rawMaterials: [{ name: 'Whole fish (landed)', qtyPerUnit: 1.4, unit: 't', price: 450, importedShare: 0, basis: 'Landed price ≈ OMR 450/t average (estimate; species-dependent). 1.4 t whole fish per t product.' }],
    electricityKwhPerUnit: 600, electricityTariff: 'nonres', waterM3PerUnit: 8, gasMMBtuPerUnit: 0, fuelLPerUnit: 5, consumablesPerUnit: 8, packagingPerUnit: 35, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [{ name: 'Fish waste to fishmeal', qtyPerUnit: 0.35, unit: 't', price: 40, basis: 'Estimate OMR 40/t.' }],
    price: 1000, priceRange: [750, 1400], priceBasis: 'Frozen fish export FOB ≈ OMR 1,000/t (estimate; species mix). Verify with exporter data (NCSI trade statistics).', priceKind: 'producer (ex-works)', salesFraction: 0.95,
    labourRef: [L('Plant manager', 1, 2000, true), L('QA / veterinary', 3, 900, true), L('Processing workers', 40, 200, false), L('Omani staff', 12, 400, true), L('Refrigeration technicians', 4, 500, false)], labourScaleExponent: 0.5,
    maintenancePct: 0.035, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 8000, marketingPctRevenue: 0.03,
    workingCapitalPct: 0.2, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Plate & blast freezing', trl: 9, selected: true, pros: 'Standard', cons: 'Energy intensive' }, { name: 'IQF tunnel freezing', trl: 9, pros: 'Premium products', cons: 'Higher capex' }],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'boat', label: 'Landing site', symbol: 'truck', col: 0, row: 1 }, { id: 'rec', label: 'Receiving & icing', symbol: 'process', col: 1, row: 1 }, { id: 'grade', label: 'Grading', symbol: 'filter', col: 2, row: 1 },
      { id: 'fil', label: 'Filleting / cleaning', symbol: 'press', col: 3, row: 1 }, { id: 'frz', label: 'Blast freezer', symbol: 'cooler', col: 4, row: 1 }, { id: 'pack', label: 'Packing', symbol: 'package', col: 5, row: 1 },
      { id: 'cs', label: 'Cold store −25 °C', symbol: 'storage', col: 6, row: 1 }, { id: 'exp', label: 'Reefer export', symbol: 'customer', col: 7, row: 1 }, { id: 'ref', label: 'NH₃ refrigeration', symbol: 'utility', col: 4, row: 0 },
      { id: 'meal', label: 'Fishmeal plant', symbol: 'dryer', col: 3, row: 2 }, { id: 'ww', label: 'Wastewater treatment', symbol: 'waste', col: 2, row: 2 },
    ], edges: [
      { from: 'boat', to: 'rec' }, { from: 'rec', to: 'grade' }, { from: 'grade', to: 'fil' }, { from: 'fil', to: 'frz' }, { from: 'frz', to: 'pack' }, { from: 'pack', to: 'cs' }, { from: 'cs', to: 'exp' },
      { from: 'ref', to: 'frz', kind: 'utility' }, { from: 'fil', to: 'meal', label: 'Offal' }, { from: 'grade', to: 'ww', kind: 'waste' },
    ] },
    materialBalanceNote: '1.4 t whole fish → 1.0 t product + 0.35 t offal (fishmeal feed) + 0.05 t losses.',
    energyNote: 'Freezing and cold storage ≈ 600 kWh/t.', wastes: ['Offal', 'High-BOD wastewater'], environment: ['Wastewater discharge permit', 'Odour control'], safety: ['Ammonia refrigeration', 'Cold-room work'],
    integration: ['Fishmeal from offal', 'Solar PV for refrigeration'],
    marketNotes: { demand: 'Oman has a large artisanal and industrial fishery; government targets value-added processing (Duqm fishery port, Sur).', competitors: 'Existing processors in Duqm, Sur, Muscat.', customers: 'Exporters to GCC, Asia, EU (requires EU approval).', channels: 'Export contracts, domestic retail.', importExport: 'Net exporter of fish.', seasonality: 'Seasonal landings (sardine, tuna).', risks: 'Catch variability, export health certification.' },
    preferredLocations: ['duqm', 'sur', 'salalah_fz', 'sohar_ic'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'concrete_blocks', name: 'Concrete block & precast factory', nameAr: 'مصنع الطابوق الإسمنتي', sector: 'Construction materials', kind: 'process',
    keywords: ['concrete', 'block', 'blocks', 'brick', 'precast', 'cement', 'construction material', 'paver', 'طابوق', 'خرسانة', 'إسمنت'],
    unit: 'block', unitLong: 'blocks (20 cm hollow)', capacityRef: 10_000_000, capacityRange: [1_000_000, 50_000_000], operatingHours: 4800, utilisation: 0.7, rampUp: [0.7], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 600_000, scaleExponent: 0.6, importedEquipmentShare: 0.8,
    equipmentList: ['Batching plant & mixer', 'Automatic block machine', 'Curing racks / chambers', 'Aggregate bins & conveyors', 'Forklifts', 'Cement silos'],
    costBasisNote: 'Delivered equipment ≈ USD 1.5 M for 10 M blocks/yr; light-industry factors. Engineering estimate.',
    landAreaRef: 20000, landScaleExponent: 0.6, landClass: 'medium',
    rawMaterials: [
      { name: 'Cement (OPC)', qtyPerUnit: 0.0022, unit: 't', price: 28, importedShare: 0, basis: 'Local cement ≈ OMR 28/t bulk (estimate).' },
      { name: 'Aggregates & sand', qtyPerUnit: 0.015, unit: 't', price: 4, importedShare: 0, basis: 'Crushed aggregate ≈ OMR 4/t delivered (estimate).' },
    ],
    electricityKwhPerUnit: 0.05, electricityTariff: 'nonres', waterM3PerUnit: 0.003, gasMMBtuPerUnit: 0, fuelLPerUnit: 0.003, consumablesPerUnit: 0.004, packagingPerUnit: 0.002, transportTonnesPerUnit: 0.018, market: 'local',
    byProducts: [], price: 0.22, priceRange: [0.17, 0.28], priceBasis: 'Ex-factory 20 cm hollow block ≈ OMR 0.22 (estimate). Verify with local supplier quotes.', priceKind: 'producer (ex-works)', salesFraction: 0.9,
    labourRef: [L('Manager', 1, 1500, true), L('Machine operators', 6, 300, false), L('Labourers & drivers', 14, 200, false), L('Omani staff', 6, 400, true), L('Sales', 2, 600, true)], labourScaleExponent: 0.5,
    maintenancePct: 0.04, insurancePct: 0.005, adminPctOfLabour: 0.15, licencesAnnual: 3000, marketingPctRevenue: 0.02,
    workingCapitalPct: 0.2, startupPct: 0.02, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Vibro-compaction block machine', trl: 9, selected: true, pros: 'Standard', cons: 'Dust/noise' }, { name: 'AAC (autoclaved aerated) blocks', trl: 9, pros: 'Insulation, premium', cons: 'Autoclave capex' }],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'agg', label: 'Aggregate stockpile', symbol: 'storage', col: 0, row: 1 }, { id: 'cem', label: 'Cement silo', symbol: 'silo', col: 0, row: 0 }, { id: 'bat', label: 'Batching', symbol: 'mixer', col: 1, row: 1 },
      { id: 'mix', label: 'Pan mixer', symbol: 'mixer', col: 2, row: 1 }, { id: 'bm', label: 'Block machine', symbol: 'press', col: 3, row: 1 }, { id: 'cure', label: 'Curing', symbol: 'storage', col: 4, row: 1 },
      { id: 'yard', label: 'Stacking yard', symbol: 'storage', col: 5, row: 1 }, { id: 'cust', label: 'Contractors', symbol: 'customer', col: 6, row: 1 }, { id: 'w', label: 'Water', symbol: 'utility', col: 1, row: 0 }, { id: 'rej', label: 'Rejects → crushed', symbol: 'waste', col: 4, row: 2 },
    ], edges: [{ from: 'agg', to: 'bat' }, { from: 'cem', to: 'bat' }, { from: 'w', to: 'mix', kind: 'utility' }, { from: 'bat', to: 'mix' }, { from: 'mix', to: 'bm' }, { from: 'bm', to: 'cure' }, { from: 'cure', to: 'yard' }, { from: 'yard', to: 'cust' }, { from: 'cure', to: 'rej', kind: 'waste' }] },
    materialBalanceNote: '≈ 17.2 kg dry mix per block (2.2 kg cement + 15 kg aggregate) + ~3 L water.', energyNote: '≈ 0.05 kWh/block.',
    wastes: ['Broken blocks (recycled as aggregate)', 'Dust'], environment: ['Dust suppression', 'Noise'], safety: ['Heavy machinery', 'Silica dust'], integration: ['Use recycled aggregate'],
    marketNotes: { demand: 'Tied to construction activity and housing programmes.', competitors: 'Many local block factories; market is local due to transport cost.', customers: 'Contractors, developers.', channels: 'Direct sales.', importExport: 'Not traded (heavy, low value).', seasonality: 'Slower in peak summer.', risks: 'Construction cycle, price competition.' },
    preferredLocations: ['rusayl', 'samail', 'nizwa', 'sohar_ic'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'pet_recycling', name: 'PET bottle recycling (flakes / rPET)', nameAr: 'مصنع إعادة تدوير البلاستيك', sector: 'Recycling & waste management', kind: 'process',
    keywords: ['recycling', 'recycle', 'pet', 'bottle', 'waste', 'waste management', 'rpet', 'circular', 'تدوير', 'نفايات'],
    unit: 't', unitLong: 'tonnes clean PET flakes', capacityRef: 10000, capacityRange: [1000, 40000], operatingHours: 7200, utilisation: 0.75, rampUp: [0.6], constructionYears: 1, capexPhasing: [1], lifetime: 12,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 1_500_000, scaleExponent: 0.6, importedEquipmentShare: 0.95,
    equipmentList: ['Bale breaker & trommel', 'Label remover', 'NIR sorting', 'Wet granulator', 'Hot wash & friction washers', 'Float–sink separation', 'Dryer', 'Flake bagging'],
    costBasisNote: 'Delivered equipment ≈ USD 4 M for 10 kt/yr wash line. Engineering estimate.',
    landAreaRef: 12000, landScaleExponent: 0.6, landClass: 'medium',
    rawMaterials: [{ name: 'Post-consumer PET bales', qtyPerUnit: 1.3, unit: 't', price: 120, importedShare: 0, basis: 'Collected bales ≈ OMR 120/t (estimate; depends on be’ah collection contracts). Yield 77%.' }],
    electricityKwhPerUnit: 450, electricityTariff: 'nonres', waterM3PerUnit: 3, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 15, packagingPerUnit: 4, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [{ name: 'PP/PE caps & labels', qtyPerUnit: 0.12, unit: 't', price: 60, basis: 'Estimate OMR 60/t.' }],
    price: 300, priceRange: [220, 420], priceBasis: 'Clear PET flakes ≈ OMR 300/t (≈ USD 780/t) export (estimate; tracks virgin PET). Verify with recyclate market reports.', priceKind: 'commodity benchmark', salesFraction: 0.95,
    labourRef: [L('Manager', 1, 1800, true), L('Engineers', 2, 1100, true), L('Sorters & operators', 25, 220, false), L('Omani staff', 8, 400, true)], labourScaleExponent: 0.5,
    maintenancePct: 0.04, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 5000, marketingPctRevenue: 0.02,
    workingCapitalPct: 0.15, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Hot-wash flake line', trl: 9, selected: true, pros: 'Proven', cons: 'Water use' }, { name: 'Bottle-to-bottle (SSP decontamination)', trl: 9, pros: 'Food-grade premium', cons: 'Higher capex' }],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'bale', label: 'PET bales', symbol: 'truck', col: 0, row: 1 }, { id: 'bb', label: 'Bale breaker / trommel', symbol: 'crusher', col: 1, row: 1 }, { id: 'nir', label: 'NIR sorting', symbol: 'filter', col: 2, row: 1 },
      { id: 'gr', label: 'Wet granulator', symbol: 'crusher', col: 3, row: 1 }, { id: 'hw', label: 'Hot wash', symbol: 'mixer', col: 4, row: 1 }, { id: 'fs', label: 'Float–sink', symbol: 'separator', col: 5, row: 1 },
      { id: 'dry', label: 'Dryer', symbol: 'dryer', col: 6, row: 1 }, { id: 'bag', label: 'Flake bagging', symbol: 'package', col: 7, row: 1 }, { id: 'cust', label: 'Fibre/strapping/bottle makers', symbol: 'customer', col: 8, row: 1 },
      { id: 'caps', label: 'PP/PE caps (by-product)', symbol: 'product', col: 5, row: 2 }, { id: 'ww', label: 'Wash-water treatment', symbol: 'waste', col: 4, row: 2 }, { id: 'rej', label: 'Rejects to landfill', symbol: 'waste', col: 2, row: 2 },
    ], edges: [{ from: 'bale', to: 'bb' }, { from: 'bb', to: 'nir' }, { from: 'nir', to: 'gr' }, { from: 'gr', to: 'hw' }, { from: 'hw', to: 'fs' }, { from: 'fs', to: 'dry' }, { from: 'dry', to: 'bag' }, { from: 'bag', to: 'cust' }, { from: 'fs', to: 'caps' }, { from: 'hw', to: 'ww', kind: 'waste' }, { from: 'nir', to: 'rej', kind: 'waste' }] },
    materialBalanceNote: '1.30 t bales → 1.00 t flakes + 0.12 t caps/labels + 0.18 t moisture, dirt and rejects.', energyNote: '≈ 450 kWh/t (granulation, hot wash heating, drying).',
    wastes: ['Contaminated wash water', 'Labels/dirt rejects'], environment: ['Diverts plastic from landfill', 'Wastewater treatment needed'], safety: ['Rotating equipment', 'Caustic wash solution'], integration: ['Supply rPET to local converters'],
    marketNotes: { demand: 'Brand-owner recycled-content targets and GCC extended producer responsibility drive demand.', competitors: 'Small local recyclers; UAE recyclers.', customers: 'Fibre, strapping, sheet and bottle producers.', channels: 'Export via Sohar; local converters.', importExport: 'Export of flakes.', seasonality: 'Low', risks: 'Feedstock collection reliability, virgin PET price swings.' },
    preferredLocations: ['sohar_ic', 'rusayl', 'khazaen', 'sohar_fz'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'cold_warehouse', name: 'Logistics warehouse (ambient & cold chain)', nameAr: 'مستودع لوجستي', sector: 'Logistics & transportation', kind: 'logistics',
    keywords: ['logistics', 'warehouse', 'warehousing', 'cold chain', 'cold storage', 'distribution', 'transport', 'trucking', 'مستودع', 'لوجستي', 'نقل'],
    unit: 'pallet', unitLong: 'pallet-positions (annual rental)', capacityRef: 10000, capacityRange: [500, 100000], operatingHours: 8760, utilisation: 0.8, rampUp: [0.5, 0.7], constructionYears: 1, capexPhasing: [1], lifetime: 20,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 2_400_000, scaleExponent: 0.85, importedEquipmentShare: 0.5,
    equipmentList: ['Steel-frame warehouse (8,000 m²) with 30% cold section', 'Racking', 'Refrigeration units', 'Forklifts/reach trucks', 'WMS software', 'Loading docks'],
    costBasisNote: 'Built warehouse ≈ OMR 250/m² incl. racking, plus cold-room panels and refrigeration. Engineering estimate.',
    landAreaRef: 16000, landScaleExponent: 0.9, landClass: 'light',
    rawMaterials: [], electricityKwhPerUnit: 180, electricityTariff: 'nonres', waterM3PerUnit: 0.2, gasMMBtuPerUnit: 0, fuelLPerUnit: 5, consumablesPerUnit: 2, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'local',
    byProducts: [], price: 84, priceRange: [60, 120], priceBasis: 'Blended rent ≈ OMR 7 per pallet-position per month (ambient lower, cold higher) incl. handling. Estimate – verify with 3PL quotes.', priceKind: 'retail', salesFraction: 1,
    labourRef: [L('Warehouse manager', 1, 1500, true), L('Supervisors', 3, 600, true), L('Forklift operators & pickers', 20, 230, false), L('Admin/customer service', 4, 500, true)], labourScaleExponent: 0.6,
    maintenancePct: 0.02, insurancePct: 0.005, adminPctOfLabour: 0.2, licencesAnnual: 4000, marketingPctRevenue: 0.03,
    workingCapitalPct: 0.05, startupPct: 0.02, salvagePct: 0.1, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Selective racking + forklifts', trl: 9, selected: true, pros: 'Flexible', cons: 'Lower density' }, { name: 'Automated storage (AS/RS)', trl: 9, pros: 'High density, low labour', cons: 'High capex' }],
    pfd: { diagramType: 'Operational workflow', nodes: [
      { id: 'in', label: 'Inbound trucks / port', symbol: 'truck', col: 0, row: 1 }, { id: 'rec', label: 'Receiving & QC', symbol: 'process', col: 1, row: 1 }, { id: 'put', label: 'Put-away (WMS)', symbol: 'process', col: 2, row: 1 },
      { id: 'amb', label: 'Ambient storage', symbol: 'storage', col: 3, row: 0 }, { id: 'cold', label: 'Cold storage', symbol: 'storage', col: 3, row: 2 }, { id: 'pick', label: 'Picking & packing', symbol: 'package', col: 4, row: 1 },
      { id: 'disp', label: 'Dispatch', symbol: 'truck', col: 5, row: 1 }, { id: 'cust', label: 'Retailers / customers', symbol: 'customer', col: 6, row: 1 },
    ], edges: [{ from: 'in', to: 'rec' }, { from: 'rec', to: 'put' }, { from: 'put', to: 'amb' }, { from: 'put', to: 'cold' }, { from: 'amb', to: 'pick' }, { from: 'cold', to: 'pick' }, { from: 'pick', to: 'disp' }, { from: 'disp', to: 'cust' }] },
    materialBalanceNote: 'Throughput, not conversion: inventory turns × pallet positions.', energyNote: 'Refrigeration dominates (≈ 180 kWh per pallet-position-year blended).',
    wastes: ['Packaging waste'], environment: ['Refrigerant management (low-GWP)'], safety: ['Forklift traffic', 'Racking collapse', 'Cold exposure'], integration: ['Rooftop solar on warehouse roof'],
    marketNotes: { demand: 'Growth in e-commerce, food imports and port-centric logistics.', competitors: 'Asyad, international 3PLs, free-zone warehouses.', customers: 'FMCG importers, retailers, pharma.', channels: 'Contracts with importers.', importExport: 'Supports import/re-export flows.', seasonality: 'Ramadan and summer peaks', risks: 'Occupancy, rental price pressure.' },
    preferredLocations: ['khazaen', 'sohar_fz', 'rusayl', 'salalah_fz'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: false },
  },
  {
    id: 'cafe', name: 'Café / coffee shop (small commercial business)', nameAr: 'مقهى', sector: 'Retail & commercial', kind: 'commercial',
    keywords: ['cafe', 'café', 'coffee', 'coffee shop', 'restaurant', 'bakery', 'shop', 'retail', 'store', 'kiosk', 'مقهى', 'قهوة', 'مطعم', 'محل'],
    unit: 'serving', unitLong: 'servings sold', capacityRef: 120000, capacityRange: [20000, 600000], operatingHours: 5100, utilisation: 0.7, rampUp: [0.6, 0.85], constructionYears: 1, capexPhasing: [1], lifetime: 8,
    capexBasis: 'installed', factorPreset: 'commercial', equipmentCostRef: 45000, scaleExponent: 0.7, importedEquipmentShare: 0.6,
    equipmentList: ['Espresso machine & grinders', 'Refrigerated display', 'Kitchen equipment', 'Furniture & interior fit-out', 'POS system', 'Signage'],
    costBasisNote: 'Fit-out and equipment ≈ OMR 45,000 for a 150 m² café. Estimate – verify with fit-out contractor quotes.',
    landAreaRef: 150, landScaleExponent: 0.7, landClass: 'commercial',
    rawMaterials: [{ name: 'Coffee, milk, food ingredients', qtyPerUnit: 1, unit: 'per serving', price: 0.45, importedShare: 0, basis: 'Ingredient cost ≈ OMR 0.45 per serving (≈ 28% of price) – estimate.' }],
    electricityKwhPerUnit: 0.15, electricityTariff: 'nonres', waterM3PerUnit: 0.002, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0.03, packagingPerUnit: 0.08, transportTonnesPerUnit: 0, market: 'local',
    byProducts: [], price: 1.6, priceRange: [1.2, 2.2], priceBasis: 'Average ticket per serving ≈ OMR 1.6 ex-VAT (estimate for Muscat specialty cafés). Retail price.', priceKind: 'retail', salesFraction: 1,
    labourRef: [L('Omani manager', 1, 700, true), L('Baristas', 4, 260, false), L('Omani barista', 1, 400, true)], labourScaleExponent: 0.6,
    maintenancePct: 0.04, insurancePct: 0.01, adminPctOfLabour: 0.1, licencesAnnual: 1500, marketingPctRevenue: 0.03,
    workingCapitalPct: 0.1, startupPct: 0.05, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Specialty coffee bar', trl: 9, selected: true, pros: 'Higher margin', cons: 'Skilled baristas' }, { name: 'Drive-through kiosk', trl: 9, pros: 'Low rent, high volume', cons: 'Limited menu' }],
    pfd: { diagramType: 'Operational workflow', nodes: [
      { id: 'sup', label: 'Suppliers (coffee, dairy)', symbol: 'truck', col: 0, row: 1 }, { id: 'st', label: 'Storage & cold room', symbol: 'storage', col: 1, row: 1 }, { id: 'prep', label: 'Preparation (bar & kitchen)', symbol: 'process', col: 2, row: 1 },
      { id: 'ord', label: 'Ordering / POS', symbol: 'process', col: 2, row: 0 }, { id: 'serve', label: 'Serving', symbol: 'package', col: 3, row: 1 }, { id: 'cust', label: 'Customers (dine-in, takeaway, delivery apps)', symbol: 'customer', col: 4, row: 1 }, { id: 'waste', label: 'Food & packaging waste', symbol: 'waste', col: 3, row: 2 },
    ], edges: [{ from: 'sup', to: 'st' }, { from: 'st', to: 'prep' }, { from: 'cust', to: 'ord', kind: 'info', label: 'Order' }, { from: 'ord', to: 'prep', kind: 'info' }, { from: 'prep', to: 'serve' }, { from: 'serve', to: 'cust' }, { from: 'serve', to: 'waste', kind: 'waste' }] },
    materialBalanceNote: 'Not applicable (service business).', energyNote: '≈ 0.15 kWh per serving (machines, refrigeration, AC share).',
    wastes: ['Coffee grounds', 'Disposable cups'], environment: ['Minimal'], safety: ['Food hygiene (municipality licence)', 'Fire safety (Civil Defence)'], integration: ['Delivery-app sales channel'],
    marketNotes: { demand: 'Strong café culture growth in Muscat; footfall depends on mall/street location.', competitors: 'International chains and many independent cafés.', customers: 'Young professionals, students, families.', channels: 'Dine-in, takeaway, Talabat-type delivery apps.', importExport: 'N/A', seasonality: 'Ramadan daytime closure; winter tourism peak.', risks: 'High rent, intense competition, location risk.' },
    preferredLocations: ['muscat'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: false },
  },
  {
    id: 'it_services', name: 'Technology / professional services company', nameAr: 'شركة خدمات تقنية', sector: 'Technology & services', kind: 'service',
    keywords: ['software', 'it', 'technology', 'app', 'consulting', 'services', 'digital', 'saas', 'tech', 'engineering services', 'برمجيات', 'تقنية', 'خدمات'],
    unit: 'hour', unitLong: 'billable hours', capacityRef: 30000, capacityRange: [2000, 300000], operatingHours: 2000, utilisation: 0.7, rampUp: [0.5, 0.8], constructionYears: 1, capexPhasing: [1], lifetime: 8,
    capexBasis: 'installed', factorPreset: 'commercial', equipmentCostRef: 60000, scaleExponent: 0.8, importedEquipmentShare: 0.5,
    equipmentList: ['Laptops & workstations', 'Servers / cloud set-up', 'Office fit-out', 'Software licences'],
    costBasisNote: 'Office fit-out and IT ≈ OMR 60,000 for ~20 staff. Estimate.',
    landAreaRef: 250, landScaleExponent: 0.8, landClass: 'commercial',
    rawMaterials: [], electricityKwhPerUnit: 1.0, electricityTariff: 'nonres', waterM3PerUnit: 0, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0.5, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'local',
    byProducts: [], price: 22, priceRange: [15, 35], priceBasis: 'Blended billing rate ≈ OMR 22/hour (estimate for Omani IT/engineering services). Verify with tender benchmarks.', priceKind: 'retail', salesFraction: 1,
    labourRef: [L('Managing director', 1, 2500, true), L('Senior engineers/consultants', 6, 1500, true), L('Developers/analysts (expat)', 8, 900, false), L('Junior Omani staff', 4, 600, true), L('Admin & sales', 2, 700, true)], labourScaleExponent: 0.9,
    maintenancePct: 0.05, insurancePct: 0.01, adminPctOfLabour: 0.08, licencesAnnual: 12000, marketingPctRevenue: 0.04,
    workingCapitalPct: 0.5, startupPct: 0.05, salvagePct: 0, vatMode: 'recoverable', hazardous: false,
    technologies: [{ name: 'Project-based services', trl: 9, selected: true, pros: 'Low capex', cons: 'Utilisation risk' }, { name: 'SaaS product', trl: 9, pros: 'Scalable margins', cons: 'Long build-up' }],
    pfd: { diagramType: 'Operational workflow', nodes: [
      { id: 'lead', label: 'Leads / tenders', symbol: 'customer', col: 0, row: 1 }, { id: 'prop', label: 'Proposal & contract', symbol: 'process', col: 1, row: 1 }, { id: 'del', label: 'Delivery team', symbol: 'process', col: 2, row: 1 },
      { id: 'qa', label: 'QA & acceptance', symbol: 'filter', col: 3, row: 1 }, { id: 'inv', label: 'Invoicing & support', symbol: 'process', col: 4, row: 1 }, { id: 'cl', label: 'Clients', symbol: 'customer', col: 5, row: 1 },
    ], edges: [{ from: 'lead', to: 'prop', kind: 'info' }, { from: 'prop', to: 'del', kind: 'info' }, { from: 'del', to: 'qa', kind: 'info' }, { from: 'qa', to: 'inv', kind: 'info' }, { from: 'inv', to: 'cl', kind: 'info' }] },
    materialBalanceNote: 'Not applicable.', energyNote: 'Office load only.', wastes: ['E-waste'], environment: ['Minimal'], safety: ['Data protection (PDPL, RD 6/2022)'], integration: ['Knowledge Oasis Muscat incentives'],
    marketNotes: { demand: 'Government digitalisation (Oman Vision 2040) and private-sector IT spend.', competitors: 'Local integrators and regional firms.', customers: 'Ministries, SOEs, private companies.', channels: 'Tenders, direct sales.', importExport: 'Service exports possible.', seasonality: 'Budget cycle', risks: 'Payment delays, Omanisation targets for IT roles.' },
    preferredLocations: ['muscat', 'rusayl'],
    enabledPages: { pfd: true, layout: false, renewable: false, engineering: false },
  },
  {
    id: 'lng_plant', name: 'LNG liquefaction plant (natural gas → LNG for export)', nameAr: 'مصنع تسييل الغاز الطبيعي', sector: 'Oil & gas – LNG', kind: 'process',
    keywords: ['lng', 'liquefied natural gas', 'liquefaction', 'natural gas', 'gas export', 'gas liquefaction', 'الغاز الطبيعي المسال', 'تسييل'],
    unit: 't', unitLong: 'tonnes LNG', capacityRef: 1_000_000, capacityRange: [250_000, 8_000_000], operatingHours: 8200, utilisation: 0.92, rampUp: [0.7, 0.95], constructionYears: 4, capexPhasing: [0.15, 0.3, 0.35, 0.2], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 403_725_000, scaleExponent: 0.7, importedEquipmentShare: 0.8,
    equipmentList: ['Gas reception & metering', 'Acid-gas removal (amine)', 'Dehydration & mercury removal', 'NGL / heavies removal', 'Main cryogenic heat exchanger', 'Refrigerant compressors (gas-turbine driven)', 'Full-containment LNG tank', 'Jetty & loading arms', 'Flare & utilities'],
    costBasisNote: 'Installed (EPC) cost USD 1,050 per tonne/yr – OIES 2018 greenfield lean-gas reference (range USD 600–1,400/tpa; brownfield 700). Not escalated; small trains usually cost more per tonne. 0.7 scale exponent. AACE Class 5 – replace with an EPC estimate.',
    landAreaRef: 600000, landScaleExponent: 0.5, landClass: 'heavy',
    rawMaterials: [],
    electricityKwhPerUnit: 40, electricityTariff: 'crt', waterM3PerUnit: 0.3, gasMMBtuPerUnit: 57.8, fuelLPerUnit: 0, consumablesPerUnit: 1.5, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'export',
    byProducts: [{ name: 'Condensate / NGL', qtyPerUnit: 0.02, unit: 't', price: 0, basis: 'Depends on feed-gas richness; lean gas assumed. Enter a value if your gas is rich.' }],
    price: 255, priceRange: [150, 330], priceBasis: 'World Bank LNG Japan Sep 2026 USD 14.25/MMBtu less an assumed USD 1.5/MMBtu shipping to Asia = USD 12.75/MMBtu × 52 MMBtu/t × 0.3845 = OMR 255/t FOB Oman. Shipping deduction is an estimate; long-term contracts are usually oil-indexed.', priceKind: 'commodity benchmark', salesFraction: 1,
    labourRef: [L('Plant manager', 1, 6000, true), L('Process & control engineers', 25, 1800, true), L('Shift operators', 90, 750, true), L('Maintenance technicians', 60, 600, false), L('HSE & lab', 15, 900, true), L('Marine, admin & commercial', 25, 900, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.025, insurancePct: 0.006, adminPctOfLabour: 0.3, licencesAnnual: 250000, marketingPctRevenue: 0.003,
    workingCapitalPct: 0.05, startupPct: 0.03, salvagePct: 0, vatMode: 'recoverable', hazardous: true, taxRegime: 'lng',
    technologies: [
      { name: 'C3-MR propane-precooled mixed refrigerant', trl: 9, selected: true, pros: 'Industry standard for 3–5 Mtpa trains (Oman LNG, Qatar)', cons: 'Large footprint' },
      { name: 'Cascade (ConocoPhillips Optimized Cascade)', trl: 9, pros: 'Flexible, modular', cons: 'More equipment items' },
      { name: 'Single mixed refrigerant (mid-scale)', trl: 9, pros: 'Simple; suits 0.5–2 Mtpa', cons: 'Higher specific power' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'gas', label: 'Pipeline feed gas', symbol: 'feed', col: 0, row: 1 },
      { id: 'agr', label: 'Acid-gas removal', symbol: 'column', col: 1, row: 1, equipment: 'C-101' },
      { id: 'dh', label: 'Dehydration / Hg removal', symbol: 'filter', col: 2, row: 1, equipment: 'V-201' },
      { id: 'ngl', label: 'Heavies removal', symbol: 'column', col: 3, row: 1, equipment: 'C-301' },
      { id: 'mche', label: 'Main cryogenic exchanger', symbol: 'hx', col: 4, row: 1, equipment: 'E-401' },
      { id: 'ref', label: 'Refrigerant compressors', symbol: 'compressor', col: 4, row: 2, equipment: 'K-401' },
      { id: 'tank', label: 'LNG storage tank', symbol: 'tank', col: 5, row: 1, equipment: 'TK-501' },
      { id: 'jet', label: 'Jetty / LNG carrier', symbol: 'product', col: 6, row: 1 },
      { id: 'cond', label: 'Condensate', symbol: 'product', col: 3, row: 0 },
      { id: 'co2', label: 'CO₂ / H₂S to incinerator', symbol: 'waste', col: 1, row: 2 },
      { id: 'bog', label: 'Boil-off gas → fuel', symbol: 'utility', col: 5, row: 2 },
    ], edges: [
      { from: 'gas', to: 'agr' }, { from: 'agr', to: 'dh' }, { from: 'dh', to: 'ngl' }, { from: 'ngl', to: 'mche' }, { from: 'mche', to: 'tank', label: '−162 °C' }, { from: 'tank', to: 'jet' },
      { from: 'ref', to: 'mche', kind: 'utility', label: 'Mixed refrigerant' }, { from: 'ngl', to: 'cond', label: 'By-product' }, { from: 'agr', to: 'co2', kind: 'waste' }, { from: 'tank', to: 'bog', kind: 'utility' },
    ] },
    materialBalanceNote: '1 t LNG ≈ 52 MMBtu. About 10–12% of feed gas is used as fuel for the refrigerant compressors (OIES), so ≈ 57.8 MMBtu of feed gas per tonne of LNG.',
    energyNote: 'Refrigeration compressors are gas-turbine driven (fuel included in the feed-gas figure); purchased electricity ≈ 40 kWh/t for auxiliaries.',
    wastes: ['CO₂ and H₂S from acid-gas removal', 'Spent amine and mole sieve', 'Produced water'], environment: ['CO₂ emissions ≈ 0.2–0.35 t per t LNG', 'Flaring during start-up', 'Marine works and dredging'], safety: ['Cryogenic hazards and LNG spills', 'Flammable vapour clouds – area classification', 'Marine operations (MARPOL, SIGTTO)'],
    integration: ['Co-locate with Oman LNG at Qalhat (Sur) for shared jetty and tanks (brownfield ≈ 1/3 cheaper)', 'LNG bunkering hub (as Marsa LNG, Sohar)', 'Cold-energy recovery for air separation'],
    marketNotes: { demand: 'Asian and European LNG demand; Oman LNG sells mainly to Asia under long-term contracts.', competitors: 'Qatar, Australia, USA, new Middle East capacity.', customers: 'Utilities and traders in Japan, Korea, China, India, Europe.', channels: 'Long-term SPAs (oil-indexed or hub-indexed) and spot cargoes.', importExport: 'Export via Sur (Qalhat) or Sohar.', seasonality: 'Winter demand peaks in North Asia and Europe.', risks: 'Feed-gas availability (Oman uses >70% of its gas domestically), price cycles, very large capital.' },
    preferredLocations: ['sur', 'sohar_fz', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'sulphuric_acid', name: 'Sulphuric acid plant from sulphur (contact process, double absorption)', nameAr: 'مصنع حمض الكبريتيك من الكبريت', sector: 'Chemicals – inorganic / fertiliser inputs', kind: 'process',
    keywords: ['sulphuric', 'sulfuric', 'sulphuric acid', 'sulfuric acid', 'h2so4', 'oleum', 'contact process', 'acid plant', 'حمض الكبريتيك', 'كبريت', 'كبريتيك'],
    unit: 't', unitLong: 'tonnes H₂SO₄ (100% basis)', capacityRef: 495_000, capacityRange: [100_000, 5_500_000], operatingHours: 7920, utilisation: 0.92, rampUp: [0.75, 0.92], constructionYears: 2, capexPhasing: [0.4, 0.6], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 23_070_000, scaleExponent: 0.65, maxTrainCapacity: 5050 * 330, importedEquipmentShare: 0.85,
    equipmentList: ['Sulphur melter & molten-sulphur filters', 'Air drying tower + main air blower', 'Sulphur furnace (burner)', 'Waste-heat boiler (HP steam)', '4-bed V₂O₅ converter with gas–gas exchangers', 'Economisers & superheater', 'Interpass and final absorption towers (98.5% acid)', 'Acid coolers, pump tanks', 'Product acid storage tanks', 'Condensing steam turbine-generator', 'Stack with tail-gas scrubber'],
    costBasisNote: 'Installed (EPC) cost ≈ USD 40,000 per t/d of capacity → USD 60 M for 1,500 t/d. Cited anchors: Coromandel (India) 1,650 t/d for Rs 400 crore ≈ USD 31 k per t/d (2023, Indian construction costs); Ma\'aden Waad Al Shamal EPC contract USD 764 M for 15,150 t/d incl. 150 MW of heat-recovery power ≈ USD 50 k per t/d (2014). Gulf construction sits between the two. 0.65 scale exponent. AACE Class 5 – replace with a licensor (MECS, Chemetics, Topsoe, Outotec) budget quote.',
    landAreaRef: 60000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [
      { name: 'Sulphur (solid/molten, ≥ 99.5% S)', qtyPerUnit: 0.33, unit: 't', price: 294.1, importedShare: 0, dp: 'commodity.sulphur_me', basis: 'Middle East spot USD 740–790/t FOB mid-October 2026 (Kpler, via Vinachem) → USD 765/t × 0.3845. Stoichiometric 0.327 t S/t H₂SO₄ at 99.7% conversion. Very volatile: ≈ USD 500/t before 2026, USD 900–1,300 at the mid-2026 peak. Local supply from Oman refineries and gas plants – verify with supplier.' },
    ],
    electricityKwhPerUnit: 8, electricityTariff: 'crt', waterM3PerUnit: 3.5, gasMMBtuPerUnit: 0, fuelLPerUnit: 0.05, consumablesPerUnit: 1.2, packagingPerUnit: 0, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [{ name: 'Electricity export from waste-heat steam turbine', qtyPerUnit: 0.15, unit: 'MWh', price: 0, basis: 'Sulphur burning releases ≈ 5.5 GJ/t acid; Ma\'aden\'s 15,150 t/d plant has 150 MW of heat-recovery power (≈ 0.24 MWh/t gross). 0.15 MWh/t net after blower and auxiliaries is an engineering estimate. Not counted until a buyer or captive user is contracted.' }],
    price: 119.2, priceDp: 'commodity.h2so4', priceRange: [82.7, 146.1], priceBasis: 'Sulphuric acid export FOB ≈ USD 310/t (CRU, late August 2026: Europe FOB 300–320, Japan/Korea FOB 310–320) × 0.3845. Low = CRU forecast USD 215/t delivered Chile; high = India/Chile CFR 370–390. No open Middle East FOB assessment; Gulf buyers (Ma\'aden) paid 340–350 CFR (unconfirmed).', priceKind: 'commodity benchmark', salesFraction: 0.98,
    labourRef: [L('Plant manager', 1, 4000, true), L('Process & maintenance engineers', 8, 1600, true), L('Shift operators (5 shifts)', 30, 650, true), L('Maintenance technicians', 14, 550, false), L('Lab & QC', 4, 800, true), L('HSE, logistics & admin', 10, 800, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.03, insurancePct: 0.006, adminPctOfLabour: 0.3, licencesAnnual: 60000, marketingPctRevenue: 0.01,
    workingCapitalPct: 0.1, startupPct: 0.03, salvagePct: 0.03, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Sulphur burning, double contact / double absorption (DCDA)', trl: 9, selected: true, pros: '≥ 99.7% SO₂ conversion, meets emission limits, exports steam/power', cons: 'Higher capex than single absorption' },
      { name: 'DCDA with heat recovery system (HRS/HEROS)', trl: 9, pros: 'Recovers absorption heat as LP steam – up to ~30% more power', cons: 'Extra capex; best where steam has a user' },
      { name: 'Single contact + tail-gas scrubbing', trl: 9, pros: 'Lower capex for small plants', cons: 'Scrubber reagents, lower conversion' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 's', label: 'Sulphur feed', symbol: 'feed', col: 0, row: 1 },
      { id: 'mel', label: 'Sulphur melter / filter', symbol: 'mixer', col: 1, row: 1, equipment: 'M-101' },
      { id: 'air', label: 'Air', symbol: 'feed', col: 0, row: 0 },
      { id: 'dry', label: 'Drying tower', symbol: 'column', col: 1, row: 0, equipment: 'C-102' },
      { id: 'blw', label: 'Main air blower', symbol: 'compressor', col: 2, row: 0, equipment: 'K-103' },
      { id: 'fur', label: 'Sulphur furnace', symbol: 'furnace', col: 2, row: 1, equipment: 'F-201' },
      { id: 'whb', label: 'Waste-heat boiler', symbol: 'hx', col: 3, row: 1, equipment: 'E-202' },
      { id: 'cv', label: 'Converter (V₂O₅, 4 beds)', symbol: 'reactor', col: 4, row: 1, equipment: 'R-301' },
      { id: 'iat', label: 'Interpass absorber', symbol: 'column', col: 5, row: 1, equipment: 'C-302' },
      { id: 'fat', label: 'Final absorber', symbol: 'column', col: 6, row: 1, equipment: 'C-303' },
      { id: 'tk', label: 'Acid storage', symbol: 'tank', col: 7, row: 1, equipment: 'TK-401' },
      { id: 'prod', label: 'H₂SO₄ 98.5% to market', symbol: 'product', col: 8, row: 1 },
      { id: 'stg', label: 'Steam turbine-generator', symbol: 'utility', col: 3, row: 2, equipment: 'TG-501' },
      { id: 'stack', label: 'Stack (SO₂ < limit)', symbol: 'waste', col: 6, row: 2 },
    ], edges: [
      { from: 's', to: 'mel' }, { from: 'mel', to: 'fur', label: 'Molten S' }, { from: 'air', to: 'dry' }, { from: 'dry', to: 'blw', label: 'Dry air' }, { from: 'blw', to: 'fur' },
      { from: 'fur', to: 'whb', label: 'SO₂ gas ~1,100 °C' }, { from: 'whb', to: 'cv' }, { from: 'cv', to: 'iat', label: 'SO₃' }, { from: 'iat', to: 'cv', label: 'Back to bed 4' }, { from: 'cv', to: 'fat' },
      { from: 'iat', to: 'tk' }, { from: 'fat', to: 'tk' }, { from: 'tk', to: 'prod' }, { from: 'whb', to: 'stg', kind: 'utility', label: 'HP steam' }, { from: 'fat', to: 'stack', kind: 'waste' },
    ] },
    materialBalanceNote: 'S + O₂ → SO₂; SO₂ + ½O₂ → SO₃ (V₂O₅); SO₃ + H₂O → H₂SO₄ (absorbed in 98.5% acid). 0.327 t S per t H₂SO₄ stoichiometric; 0.33 t used (99.7% conversion, small losses). Process water ≈ 0.18 t/t plus boiler feed water.',
    energyNote: 'Strongly exothermic (≈ 5.5 GJ/t acid). The waste-heat boiler raises HP steam that drives a turbine-generator, so the plant covers its own blower power and usually exports electricity. Purchased electricity ≈ 8 kWh/t for start-up and auxiliaries; no natural gas needed except start-up preheating (diesel/LPG burner).',
    wastes: ['Spent V₂O₅ catalyst (screened every 1–2 years, returned to supplier)', 'Sulphur filter cake (ash)', 'Boiler and cooling-tower blowdown'],
    environment: ['SO₂ and acid mist at the stack (DCDA + candle filters keep within limits)', 'Acid spills to ground – bunded tanks', 'Cooling water discharge'],
    safety: ['Highly corrosive acid – PPE, bunding, emergency showers', 'SO₂/SO₃ toxic gas release', 'Molten sulphur fires and H₂S from molten sulphur pits', 'Steam system pressure hazards'],
    integration: ['Sell steam or power to neighbours (Sohar Industrial Port cluster)', 'Supply acid to metals processing, phosphate fertilisers, water treatment and detergents', 'Use refinery/gas-plant sulphur from Oman producers'],
    marketNotes: { demand: 'Phosphate fertilisers (≈ half of world use), copper/nickel leaching (Chile, DRC), metals, chemicals, water treatment.', competitors: 'Ma\'aden (Saudi Arabia), OCP (Morocco), smelter acid from China/Japan/Korea, GCC producers.', customers: 'Phosphate fertiliser plants, mining companies, chemical traders, local industry (detergents, water treatment).', channels: 'Bulk chemical tankers from Sohar/Duqm; road tankers locally; term contracts with traders.', importExport: 'Acid is shipped as a liquid bulk chemical; sulphur is a GCC export product.', seasonality: 'Fertiliser season affects demand in India and Brazil.', risks: 'Sulphur price spikes (2026 shortage), acid price swings, freight for a low-value bulk liquid, corrosion and safety.' },
    preferredLocations: ['sohar_fz', 'sohar_ic', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'sulphur_wdg', name: 'Sulphur 80% WDG fungicide formulation plant (water-dispersible granules)', nameAr: 'مصنع مبيد الكبريت ٨٠٪ حبيبات قابلة للانتشار في الماء', sector: 'Agrochemicals – fungicide formulation', kind: 'process',
    keywords: ['wdg', 'wg', 'water dispersible', 'water-dispersible', 'granules', 'fungicide', 'pesticide', 'agrochemical', 'wettable sulphur', 'wettable sulfur', 'sulphur 80', 'sulfur 80', 'sulphur', 'sulfur', 'sulphur fungicide', 'sulfur fungicide', 'formulation', 'مبيد', 'مبيدات', 'كبريت زراعي', 'فطري'],
    unit: 't', unitLong: 'tonnes Sulphur 80% WDG', capacityRef: 5000, capacityRange: [1500, 33000], operatingHours: 7200, utilisation: 0.75, rampUp: [0.5, 0.7], constructionYears: 1, capexPhasing: [1], lifetime: 15,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 230_000, scaleExponent: 0.6, importedEquipmentShare: 0.95,
    equipmentList: ['Sulphur & additive dosing, premix tanks (SS316)', 'Horizontal bead mill (wet micronisation to 2–5 µm)', 'Slurry ageing / homogenising tanks', 'Spray-drying granulation tower with gas-fired air heater', 'Integrated vibrating fluid-bed dryer/cooler', 'Vibro sifters (fines & oversize recycled)', 'Bag filter / cyclone dust collection', 'Filling & packing line (1 kg, 5 kg, 25 kg)', 'Nitrogen generator (inerting), boiler, DG set', 'QC lab (suspensibility, wettability, particle size)'],
    costBasisNote: 'Delivered equipment OMR 230 k (≈ USD 600 k) for 5,000 t/yr. Anchors: EIRI plant & machinery Rs 4 Cr for 6,500 t/yr (Indian ex-works, ≈ USD 0.5 M); AKSH turnkey line from ₹65 lakh (250 kg/h); ACI Formulations Bangladesh 4,000 t/yr total project Tk 135 M ≈ USD 2 M (2008). About 25% added for freight, flame-proof electrics and Gulf specification. Light-industry factors for installation, building and engineering. AACE Class 5 – replace with supplier quotations.',
    landAreaRef: 4000, landScaleExponent: 0.6, landClass: 'medium',
    rawMaterials: [
      { name: 'Sulphur technical (≥ 99.5% S, powder/lump)', qtyPerUnit: 0.805, unit: 't', price: 294.1, importedShare: 0, dp: 'commodity.sulphur_me', basis: 'Middle East spot USD 765/t FOB (mid-Oct 2026, Kpler via Vinachem). 80% w/w active plus 0.6% loss. Oman refinery/gas-plant sulphur – verify grade (low ash, low arsenic) with supplier.' },
      { name: 'Dispersing agents (sodium lignosulphonate + naphthalene sulphonate condensate)', qtyPerUnit: 0.1, unit: 't', price: 384.5, importedShare: 1, basis: 'About 10% w/w (patent example US9538761 uses lignosulphonate and naphthalene/phenol sulphonate condensates). Price ≈ USD 1,000/t blended – estimate, request quotes (Borregaard, Nouryon, Indian suppliers).' },
      { name: 'Wetting agent (sodium alkyl naphthalene sulphonate)', qtyPerUnit: 0.02, unit: 't', price: 961.3, importedShare: 1, basis: 'About 2% w/w. Price ≈ USD 2,500/t – estimate.' },
      { name: 'Kaolin (China clay) filler', qtyPerUnit: 0.085, unit: 't', price: 57.7, importedShare: 0.5, basis: 'Balance to 100%. ≈ USD 150/t delivered – estimate.' },
    ],
    electricityKwhPerUnit: 300, electricityTariff: 'nonres', waterM3PerUnit: 1.1, gasMMBtuPerUnit: 4.3, fuelLPerUnit: 2, consumablesPerUnit: 3, packagingPerUnit: 30, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [],
    price: 634, priceRange: [460, 1000], priceBasis: 'Ex-factory price to distributors ≈ USD 1.65/kg: India retail Sulphur 80% WG ₹229/kg (Syngenta Thionutri 5 kg) less 18% GST and ≈ 35% trade margin ≈ ₹144/kg at ≈ 88 INR/USD; EU retail €5.34/kg (Thiovit Jet) is the upper reference; ACI Bangladesh 2008 ex-factory ≈ USD 1.06/kg the lower one. Margin and FX are estimates – confirm with GCC distributor quotes.', priceKind: 'producer (ex-works)', salesFraction: 0.85,
    labourRef: [L('General manager', 1, 2500, true), L('Formulation chemist & QC', 3, 900, true), L('Production supervisors', 2, 800, true), L('Plant operators (2 shifts)', 10, 450, false), L('Packing & warehouse workers', 10, 325, false), L('Maintenance technicians', 3, 500, false), L('Sales, registration & admin', 5, 800, true)], labourScaleExponent: 0.4,
    maintenancePct: 0.04, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 8000, marketingPctRevenue: 0.05,
    workingCapitalPct: 0.25, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Wet bead-milling + spray-drying granulation + fluid bed', trl: 9, selected: true, pros: 'Fine particles (2–5 µm), round dust-free granules, high suspensibility', cons: 'Gas for drying; higher capex' },
      { name: 'Dry air-jet milling + extrusion granulation + fluid-bed drying', trl: 9, pros: 'Lower energy, simpler', cons: 'Coarser particles, lower suspensibility; jet milling of sulphur needs inert gas' },
      { name: 'Wettable powder (WP) only, no granulation', trl: 9, pros: 'Cheapest', cons: 'Dusty, being replaced by WG in many markets' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 's', label: 'Sulphur technical', symbol: 'feed', col: 0, row: 1 },
      { id: 'add', label: 'Dispersants, wetter, kaolin', symbol: 'feed', col: 0, row: 0 },
      { id: 'pre', label: 'Premix tank (with water)', symbol: 'mixer', col: 1, row: 1, equipment: 'M-101' },
      { id: 'bm', label: 'Bead mill (2–5 µm)', symbol: 'crusher', col: 2, row: 1, equipment: 'Z-201' },
      { id: 'age', label: 'Ageing / slurry tank', symbol: 'tank', col: 3, row: 1, equipment: 'TK-202' },
      { id: 'sd', label: 'Spray-drying granulator', symbol: 'dryer', col: 4, row: 1, equipment: 'D-301' },
      { id: 'heat', label: 'Gas-fired air heater', symbol: 'furnace', col: 4, row: 0, equipment: 'H-302' },
      { id: 'fb', label: 'Fluid-bed dryer / cooler', symbol: 'cooler', col: 5, row: 1, equipment: 'D-303' },
      { id: 'sv', label: 'Vibro sifter', symbol: 'separator', col: 6, row: 1, equipment: 'S-401' },
      { id: 'pk', label: 'Filling & packing', symbol: 'package', col: 7, row: 1 },
      { id: 'prod', label: 'Sulphur 80% WDG to distributors', symbol: 'product', col: 8, row: 1 },
      { id: 'bf', label: 'Bag filter / cyclone', symbol: 'filter', col: 5, row: 2, equipment: 'F-304' },
      { id: 'w', label: 'Process water', symbol: 'utility', col: 1, row: 0 },
    ], edges: [
      { from: 's', to: 'pre' }, { from: 'add', to: 'pre' }, { from: 'w', to: 'pre', kind: 'utility' }, { from: 'pre', to: 'bm', label: 'Slurry ~50% solids' }, { from: 'bm', to: 'age' }, { from: 'age', to: 'sd' },
      { from: 'heat', to: 'sd', kind: 'utility', label: 'Hot air' }, { from: 'sd', to: 'fb', label: 'Granules' }, { from: 'fb', to: 'sv' }, { from: 'sv', to: 'pk', label: '0.2–1.5 mm' }, { from: 'pk', to: 'prod' },
      { from: 'sv', to: 'pre', label: 'Fines / oversize recycle' }, { from: 'sd', to: 'bf', kind: 'waste', label: 'Exhaust air' }, { from: 'bf', to: 'pre', label: 'Recovered dust' },
    ] },
    materialBalanceNote: 'Per tonne of product: 0.805 t sulphur (80% w/w active), ≈ 0.10 t dispersants, 0.02 t wetting agent, 0.085 t kaolin. Slurry ≈ 50% solids, so ≈ 1 t of water is evaporated per tonne of granules. Fines and oversize are recycled; bag-filter dust returns to the premix.',
    energyNote: 'Spray drying evaporates ≈ 1 t water/t product at ≈ 4.5 GJ per t water (incl. heater and exhaust losses) → ≈ 4.3 MMBtu natural gas (or LPG) per tonne – an engineering estimate. Electricity ≈ 300 kWh/t for the bead mill, atomiser, fans and packing.',
    wastes: ['Off-spec granules (reworked)', 'Wash water with sulphur fines (settled and recycled)', 'Empty raw-material bags'],
    environment: ['Dust emissions – bag filter to stack', 'Wash-water treatment', 'Pesticide waste handling under the Pesticide Law (RD 64/2006)'],
    safety: ['Sulphur dust is explosive – ATEX zoning, flame-proof motors, explosion vents, N₂ inerting of mills', 'Sulphur fires release toxic SO₂', 'Static electricity in powder handling', 'PPE for dust (eye and respiratory irritation)'],
    integration: ['Sulphur from Oman refineries and gas plants (Sohar, Fahud)', 'Gas supply for the spray dryer (pipeline in Sohar; LPG elsewhere)', 'Supply date palm and vegetable growers in Oman and GCC'],
    marketNotes: { demand: 'Sulphur is a contact fungicide/acaricide (FRAC M02) for powdery mildew on grapes, vegetables, fruit and for mites on date palms; dose 3–5 kg/ha per spray (Thiovit label).', competitors: 'Imported brands (Syngenta Thiovit/Thionutri, BASF Kumulus, Indian and Chinese formulators).', customers: 'Agricultural distributors, farms, Ministry plant-protection programmes, GCC importers.', channels: 'Distributor network; tenders; export to GCC, East Africa, South Asia.', importExport: 'Oman imports formulated pesticides; each product needs MAFWR registration (OMR 655, 65 days) and import permits.', seasonality: 'Spray seasons (autumn–spring in Oman); stock build-up before season.', risks: 'Small domestic market – export needed for scale; registration in each country; price competition from Indian/Chinese formulators; sulphur price swings.' },
    preferredLocations: ['sohar_fz', 'sohar_ic', 'rusayl'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'oil_field', name: 'Onshore oil field development (crude oil production)', nameAr: 'تطوير حقل نفط بري', sector: 'Oil & gas – upstream', kind: 'process',
    keywords: ['oil field', 'oilfield', 'oil extraction', 'oil production', 'crude', 'crude oil', 'upstream', 'petroleum', 'oil well', 'oil wells', 'drilling', 'eor', 'نفط', 'بترول', 'حقل'],
    unit: 'bbl', unitLong: 'barrels of crude oil', capacityRef: 3_650_000, capacityRange: [365_000, 36_500_000], operatingHours: 8400, utilisation: 0.95, rampUp: [0.5, 0.9], constructionYears: 2, capexPhasing: [0.45, 0.55], lifetime: 20,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 96_125_000, scaleExponent: 0.85, importedEquipmentShare: 0.75,
    equipmentList: ['Development wells (drilling & completion)', 'Artificial lift (ESP / beam pumps)', 'Flowlines & gathering', 'Production station: separators, heaters', 'Water treatment & injection', 'Export pipeline tie-in', 'Gas handling / flare'],
    costBasisNote: 'Development cost ≈ USD 25,000 per flowing bbl/day (10,000 bbl/d ≈ USD 250 M). Engineering estimate – no Oman per-barrel capex source was found. Depends strongly on reservoir depth, oil type (heavy oil/EOR costs far more) and number of wells.',
    landAreaRef: 200000, landScaleExponent: 0.7, landClass: 'heavy',
    rawMaterials: [{ name: 'Field operating cost (lifting, water handling, energy)', qtyPerUnit: 1, unit: 'per bbl', price: 2.845, importedShare: 0.2, basis: 'PDO unit operating cost 2024: USD 7.4/bbl (Oman Observer, PDO results) × 0.3845. Heavy-oil and EOR fields cost more; covers staff, power and maintenance of the field.' }],
    electricityKwhPerUnit: 0, electricityTariff: 'crt', waterM3PerUnit: 0, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0, packagingPerUnit: 0, transportTonnesPerUnit: 0, market: 'export',
    byProducts: [{ name: 'Associated gas', qtyPerUnit: 0.5, unit: 'MMBtu', price: 0, basis: 'Sold to the government gas system or reinjected; value depends on the gas sales agreement. Not counted.' }],
    price: 35.87, priceRange: [19, 45], priceBasis: 'World Bank Dubai crude Sep 2026 USD 93.3/bbl × 0.3845 = OMR 35.87/bbl. Oman Export Blend trades close to Dubai. Volatile – run the sensitivity page.', priceKind: 'commodity benchmark', salesFraction: 1,
    labourRef: [L('Asset manager', 1, 5500, true), L('Petroleum & reservoir engineers', 6, 2200, true), L('HSE, commercial & admin', 6, 1300, true)], labourScaleExponent: 0.3,
    maintenancePct: 0.005, insurancePct: 0.005, adminPctOfLabour: 0.3, licencesAnnual: 150000, marketingPctRevenue: 0.002,
    workingCapitalPct: 0.04, startupPct: 0.02, salvagePct: 0, vatMode: 'recoverable', hazardous: true, taxRegime: 'petroleum',
    technologies: [
      { name: 'Primary recovery + water injection', trl: 9, selected: true, pros: 'Lowest cost per barrel', cons: 'Recovery factor 20–40%' },
      { name: 'Steam / thermal EOR (heavy oil, e.g. Amal, Qarn Alam)', trl: 9, pros: 'Unlocks heavy oil', cons: 'High gas use and cost; solar steam (Miraah) reduces gas' },
      { name: 'Polymer / gas-injection EOR', trl: 8, pros: 'Higher recovery', cons: 'Chemical cost, complex' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'res', label: 'Reservoir / wells', symbol: 'feed', col: 0, row: 1 },
      { id: 'lift', label: 'Artificial lift (ESP)', symbol: 'pump', col: 1, row: 1, equipment: 'P-101' },
      { id: 'man', label: 'Gathering manifold', symbol: 'process', col: 2, row: 1 },
      { id: 'sep', label: '3-phase separator', symbol: 'separator', col: 3, row: 1, equipment: 'V-201' },
      { id: 'heat', label: 'Heater-treater', symbol: 'furnace', col: 4, row: 1, equipment: 'H-301' },
      { id: 'st', label: 'Crude storage', symbol: 'tank', col: 5, row: 1, equipment: 'TK-401' },
      { id: 'exp', label: 'Export pipeline → Mina Al Fahal', symbol: 'product', col: 6, row: 1 },
      { id: 'wt', label: 'Water treatment', symbol: 'filter', col: 3, row: 2, equipment: 'F-202' },
      { id: 'inj', label: 'Water injection pumps', symbol: 'pump', col: 2, row: 2, equipment: 'P-203' },
      { id: 'gas', label: 'Associated gas', symbol: 'compressor', col: 3, row: 0, equipment: 'K-204' },
    ], edges: [
      { from: 'res', to: 'lift' }, { from: 'lift', to: 'man' }, { from: 'man', to: 'sep' }, { from: 'sep', to: 'heat', label: 'Oil' }, { from: 'heat', to: 'st' }, { from: 'st', to: 'exp' },
      { from: 'sep', to: 'wt', label: 'Produced water' }, { from: 'wt', to: 'inj' }, { from: 'inj', to: 'res', label: 'Pressure support' }, { from: 'sep', to: 'gas', label: 'Gas' },
    ] },
    materialBalanceNote: '1 bbl ≈ 0.136 t (34° API). Oman fields produce several barrels of water per barrel of oil; water is treated and reinjected.',
    energyNote: 'Power for pumps and water injection is inside the PDO unit-operating-cost benchmark. Thermal EOR needs ≈ 1 MMBtu of steam heat per barrel – add it if relevant.',
    wastes: ['Produced water', 'Drilling mud and cuttings', 'Oily sludge'], environment: ['Flaring (PDO aims to end routine flaring by 2030)', 'Groundwater protection', 'Land restoration after abandonment'], safety: ['H₂S in sour fields', 'Well control and blowout prevention', 'Hydrocarbon fires'],
    integration: ['Solar steam for EOR (Miraah, Amal)', 'Associated gas to the national gas grid', 'Produced water for reed-bed treatment (Nimr)'],
    marketNotes: { demand: 'Global crude demand; Oman produced ≈ 775,000 bbl/day in mid-2025 under OPEC+ quotas.', competitors: 'Other Middle East grades (Dubai, Murban).', customers: 'Mainly Asian refiners (China, India) and the Duqm (OQ8) and Sohar refineries.', channels: 'Oman Export Blend via Mina Al Fahal; marketed through OQ Trading.', importExport: 'Export.', seasonality: 'None', risks: 'Oil price volatility, OPEC+ quota cuts, reservoir uncertainty, EPSA terms set by the Ministry of Energy and Minerals.' },
    preferredLocations: ['ibri', 'duqm', 'sohar_ic'],
    enabledPages: { pfd: true, layout: false, renewable: false, engineering: true },
  },
  {
    id: 'dairy_plant', name: 'Dairy processing plant (fresh milk, laban, yoghurt)', nameAr: 'مصنع ألبان', sector: 'Food manufacturing – dairy', kind: 'food',
    keywords: ['dairy', 'milk', 'laban', 'yoghurt', 'yogurt', 'cheese', 'uht', 'butter', 'ألبان', 'حليب', 'لبن', 'زبادي', 'أجبان'],
    unit: 'kL', unitLong: 'kilolitres of dairy products (1 kL = 1,000 L)', capacityRef: 50_000, capacityRange: [5_000, 250_000], operatingHours: 6000, utilisation: 0.8, rampUp: [0.6, 0.85], constructionYears: 2, capexPhasing: [0.5, 0.5], lifetime: 20,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 9_600_000, scaleExponent: 0.6, importedEquipmentShare: 0.9,
    equipmentList: ['Milk reception & chilling', 'Separators & standardisation', 'Pasteuriser / UHT unit', 'Homogeniser', 'Fermentation tanks (laban, yoghurt)', 'Aseptic & bottle filling lines', 'CIP system', 'Cold store & chilled fleet loading', 'Ammonia refrigeration, boiler'],
    costBasisNote: 'Delivered equipment ≈ USD 25 M for 50,000 kL/yr (~150,000 L/day). Engineering estimate. Case study for scale: Mazoon Dairy, Al Buraimi – 650,000 L/day capacity, 12 lines (Oman Observer 2026).',
    landAreaRef: 30000, landScaleExponent: 0.6, landClass: 'light',
    rawMaterials: [{ name: 'Raw milk (farm-gate)', qtyPerUnit: 1.02, unit: 'kL', price: 220, importedShare: 0, basis: 'Raw milk ≈ OMR 0.22/L from contracted farms (estimate – no published Omani farm-gate price was found). Own dairy herds need a separate farm budget.' }],
    electricityKwhPerUnit: 60, electricityTariff: 'nonres', waterM3PerUnit: 3, gasMMBtuPerUnit: 0.25, fuelLPerUnit: 0, consumablesPerUnit: 8, packagingPerUnit: 45, transportTonnesPerUnit: 1.03, market: 'domestic',
    byProducts: [{ name: 'Cream / butterfat surplus', qtyPerUnit: 0.01, unit: 't', price: 0, basis: 'Used in own products; enter a value if sold.' }],
    price: 420, priceRange: [350, 600], priceBasis: 'Ex-factory ≈ OMR 0.42/L blended across fresh milk, laban and yoghurt (estimate). Retail prices are higher (distributor and shop margins). Verify with distributor offers.', priceKind: 'producer (ex-works)', salesFraction: 0.92,
    labourRef: [L('Plant manager', 1, 2500, true), L('QA, lab & food technologists', 8, 900, true), L('Line operators', 40, 350, true), L('Line operators (expat)', 25, 250, false), L('Maintenance & refrigeration', 10, 500, false), L('Sales, logistics & admin', 20, 650, true)], labourScaleExponent: 0.45,
    maintenancePct: 0.03, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 15000, marketingPctRevenue: 0.05,
    workingCapitalPct: 0.15, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'HTST pasteurisation + fermented products', trl: 9, selected: true, pros: 'Fresh, high-value local products', cons: 'Short shelf life, daily chilled distribution' },
      { name: 'UHT + aseptic packs', trl: 9, pros: 'Shelf-stable, exportable', cons: 'Competes with imports on price' },
      { name: 'Cheese / powder lines', trl: 9, pros: 'Uses surplus milk', cons: 'Higher capex, skills' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'farm', label: 'Dairy farms (chilled tankers)', symbol: 'truck', col: 0, row: 1 },
      { id: 'rec', label: 'Reception & chilling', symbol: 'cooler', col: 1, row: 1, equipment: 'E-101' },
      { id: 'silo', label: 'Raw milk silos', symbol: 'tank', col: 2, row: 1, equipment: 'TK-102' },
      { id: 'sep', label: 'Separator / standardisation', symbol: 'separator', col: 3, row: 1, equipment: 'S-201' },
      { id: 'past', label: 'Pasteuriser + homogeniser', symbol: 'hx', col: 4, row: 1, equipment: 'E-301' },
      { id: 'ferm', label: 'Fermentation (laban/yoghurt)', symbol: 'mixer', col: 5, row: 2, equipment: 'R-401' },
      { id: 'fill', label: 'Filling & packing', symbol: 'package', col: 6, row: 1 },
      { id: 'cold', label: 'Cold store 2–4 °C', symbol: 'storage', col: 7, row: 1 },
      { id: 'cust', label: 'Retailers / HORECA', symbol: 'customer', col: 8, row: 1 },
      { id: 'cip', label: 'CIP & wastewater', symbol: 'waste', col: 3, row: 2 },
      { id: 'blr', label: 'Boiler / refrigeration', symbol: 'utility', col: 4, row: 0 },
    ], edges: [
      { from: 'farm', to: 'rec' }, { from: 'rec', to: 'silo' }, { from: 'silo', to: 'sep' }, { from: 'sep', to: 'past' }, { from: 'past', to: 'fill', label: 'Fresh milk' }, { from: 'past', to: 'ferm' }, { from: 'ferm', to: 'fill' },
      { from: 'fill', to: 'cold' }, { from: 'cold', to: 'cust' }, { from: 'sep', to: 'cip', kind: 'waste' }, { from: 'blr', to: 'past', kind: 'utility' },
    ] },
    materialBalanceNote: '1.02 kL raw milk per kL of product (2% process losses); fat standardised to 3% for full-fat milk.',
    energyNote: 'Electricity ≈ 60 kWh per kL (refrigeration dominates in Oman’s climate); steam ≈ 0.25 MMBtu per kL.',
    wastes: ['CIP wastewater (high BOD)', 'Returned / expired product', 'Packaging waste'], environment: ['Wastewater treatment before discharge', 'Refrigerant leaks (ammonia)'], safety: ['Food safety (HACCP, ISO 22000, Oman food-safety law)', 'Ammonia refrigeration', 'Cold-chain integrity'],
    integration: ['Contract farmers in Al Batinah, Al Buraimi and Dhofar', 'Whey to animal feed', 'Rooftop solar for refrigeration load'],
    marketNotes: { demand: 'Growing population and Vision 2040 food-security goals; fresh dairy has strong local preference.', competitors: 'Mazoon Dairy, A’Safa, Al Rawabi and Almarai (imports from the UAE and Saudi Arabia).', customers: 'Hypermarkets, groceries, hotels, schools.', channels: 'Chilled direct-store delivery; distributors.', importExport: 'Oman still imports dairy from GCC neighbours – import-substitution room.', seasonality: 'Ramadan peak; summer heat raises cold-chain cost.', risks: 'Raw-milk supply and feed costs, price competition from large GCC brands, short shelf life.' },
    preferredLocations: ['buraimi', 'sohar_ic', 'raysut_ic', 'rusayl'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'poultry_plant', name: 'Integrated broiler farm & poultry processing plant', nameAr: 'مشروع دواجن متكامل (لاحم)', sector: 'Food manufacturing – poultry', kind: 'food',
    keywords: ['poultry', 'broiler', 'broilers', 'chicken', 'chickens', 'slaughterhouse', 'hatchery', 'white meat', 'دواجن', 'دجاج', 'لاحم', 'مسلخ'],
    unit: 't', unitLong: 'tonnes dressed chicken', capacityRef: 20_000, capacityRange: [2_000, 80_000], operatingHours: 6000, utilisation: 0.85, rampUp: [0.6, 0.85], constructionYears: 2, capexPhasing: [0.5, 0.5], lifetime: 20,
    capexBasis: 'factorial', factorPreset: 'light', equipmentCostRef: 12_000_000, scaleExponent: 0.65, importedEquipmentShare: 0.85,
    equipmentList: ['Climate-controlled broiler houses (evaporative cooling)', 'Hatchery & incubators', 'Feed mill or feed silos', 'Slaughter & evisceration line', 'Chilling, cutting & deboning', 'IQF / blast freezers', 'Rendering of by-products', 'Cold store and reefer fleet'],
    costBasisNote: 'Delivered equipment and houses ≈ USD 31 M for 20,000 t/yr (~12.5 million birds). Engineering estimate. Case study for scale: A’Saffa Foods, Thamrait – 60 million birds (~60,000 t) a year after its 2026 expansion.',
    landAreaRef: 400000, landScaleExponent: 0.8, landClass: 'agri',
    rawMaterials: [
      { name: 'Broiler feed (maize–soy)', qtyPerUnit: 2.4, unit: 't', price: 139, importedShare: 1, basis: 'World Bank Sep 2026: maize USD 239.6/t, soybean meal USD 447/t → 65/30 mix + 5% premix ≈ USD 315/t, plus ~15% freight to Oman ≈ OMR 139/t (estimate). FCR 1.7 kg feed per kg live weight, 72% dressing → 2.4 t feed per t dressed.' },
      { name: 'Day-old chicks', qtyPerUnit: 625, unit: 'birds', price: 0.18, importedShare: 0.3, basis: '≈ 1.6 kg dressed per bird → 625 chicks per tonne; OMR 0.18 per chick (estimate) – lower with an own hatchery.' },
    ],
    electricityKwhPerUnit: 900, electricityTariff: 'agri', waterM3PerUnit: 15, gasMMBtuPerUnit: 0, fuelLPerUnit: 20, consumablesPerUnit: 25, packagingPerUnit: 35, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [{ name: 'Feathers, offal & manure', qtyPerUnit: 0.6, unit: 't', price: 10, basis: 'Rendered meal / compost; estimate OMR 10/t.' }],
    price: 1000, priceRange: [750, 1300], priceBasis: 'Ex-farm fresh and frozen chicken ≈ OMR 1.0/kg (estimate). Cross-check: A’Saffa 2025 revenue OMR 58.2 M on ~48 M birds. World Bank US broiler benchmark Sep 2026 USD 1,810/t (OMR 696/t) is the import-parity floor.', priceKind: 'wholesale', salesFraction: 0.95,
    labourRef: [L('General manager', 1, 2500, true), L('Veterinarians & farm managers', 6, 1200, true), L('Farm workers', 60, 230, false), L('Processing line workers', 80, 250, false), L('Omani supervisors & QA', 20, 500, true), L('Sales, drivers & admin', 25, 450, true)], labourScaleExponent: 0.5,
    maintenancePct: 0.03, insurancePct: 0.006, adminPctOfLabour: 0.2, licencesAnnual: 20000, marketingPctRevenue: 0.03,
    workingCapitalPct: 0.15, startupPct: 0.03, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Closed, tunnel-ventilated houses with evaporative pads', trl: 9, selected: true, pros: 'Works in Oman summer heat, lower mortality', cons: 'High electricity use' },
      { name: 'Multi-tier cage broiler systems', trl: 9, pros: 'More birds per m²', cons: 'Higher capex, welfare scrutiny' },
      { name: 'Own feed mill + hatchery (full integration)', trl: 9, pros: 'Controls feed and chick cost', cons: 'Extra capital' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'feed', label: 'Imported grains', symbol: 'feed', col: 0, row: 0 }, { id: 'mill', label: 'Feed mill', symbol: 'crusher', col: 1, row: 0, equipment: 'X-101' },
      { id: 'hat', label: 'Hatchery', symbol: 'process', col: 0, row: 1 }, { id: 'house', label: 'Broiler houses (35–40 days)', symbol: 'greenhouse', col: 2, row: 1 },
      { id: 'sl', label: 'Slaughter & evisceration', symbol: 'process', col: 3, row: 1 }, { id: 'chill', label: 'Chilling', symbol: 'cooler', col: 4, row: 1, equipment: 'E-401' },
      { id: 'cut', label: 'Cutting & packing', symbol: 'package', col: 5, row: 1 }, { id: 'frz', label: 'Blast freezer / cold store', symbol: 'storage', col: 6, row: 1 },
      { id: 'cust', label: 'Retail & food service', symbol: 'customer', col: 7, row: 1 }, { id: 'rend', label: 'Rendering (feathers, offal)', symbol: 'dryer', col: 3, row: 2, equipment: 'D-301' },
      { id: 'man', label: 'Manure → compost', symbol: 'waste', col: 2, row: 2 },
    ], edges: [
      { from: 'feed', to: 'mill' }, { from: 'mill', to: 'house', label: 'Feed' }, { from: 'hat', to: 'house', label: 'Chicks' }, { from: 'house', to: 'sl', label: 'Live birds' }, { from: 'sl', to: 'chill' },
      { from: 'chill', to: 'cut' }, { from: 'cut', to: 'frz' }, { from: 'frz', to: 'cust' }, { from: 'sl', to: 'rend', label: 'By-products' }, { from: 'house', to: 'man', kind: 'waste' },
    ] },
    materialBalanceNote: 'Live weight ≈ 2.2 kg per bird, 72% dressing → ≈ 1.6 kg carcass. Feed conversion ratio ≈ 1.7. Mortality 3–5% (included in chick count).',
    energyNote: 'Electricity ≈ 900 kWh per tonne – tunnel fans and evaporative cooling in summer, plus chilling and freezing.',
    wastes: ['Manure and litter', 'Feathers, blood and offal', 'Processing wastewater'], environment: ['Odour and flies – buffer distance from housing', 'Wastewater (high BOD)', 'Biosecurity zones'], safety: ['Avian influenza biosecurity', 'Halal slaughter and food safety (HACCP)', 'Ammonia refrigeration'],
    integration: ['Manure to compost or biogas', 'Feathers to protein meal', 'Solar PV to cut cooling cost'],
    marketNotes: { demand: 'Oman produced about 62% of its poultry needs at end-2025; target above 74% by end-2026 (Ministry of Foreign Affairs).', competitors: 'A’Saffa Foods, Al Namaa Poultry, Sohar Poultry, Brazilian and GCC imports.', customers: 'Hypermarkets, restaurants, institutional catering.', channels: 'Direct-store delivery, distributors.', importExport: 'Import substitution – Brazil and Saudi Arabia supply much of the gap.', seasonality: 'Summer heat lowers bird performance; Ramadan demand peak.', risks: 'Imported feed price swings, disease outbreaks, competition from frozen imports.' },
    preferredLocations: ['ibri', 'raysut_ic', 'buraimi', 'mazunah'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'flour_mill', name: 'Flour mill (wheat milling)', nameAr: 'مطحنة دقيق', sector: 'Food manufacturing – grain milling', kind: 'food',
    keywords: ['flour', 'flour mill', 'wheat', 'milling', 'semolina', 'grain', 'grains', 'animal feed', 'طحين', 'دقيق', 'مطاحن', 'قمح'],
    unit: 't', unitLong: 'tonnes flour', capacityRef: 100_000, capacityRange: [15_000, 500_000], operatingHours: 7200, utilisation: 0.85, rampUp: [0.7, 0.9], constructionYears: 2, capexPhasing: [0.5, 0.5], lifetime: 25,
    capexBasis: 'factorial', factorPreset: 'solid', equipmentCostRef: 5_000_000, scaleExponent: 0.6, importedEquipmentShare: 0.9,
    equipmentList: ['Grain intake & port silos', 'Cleaning (separators, scourers, optical sorters)', 'Tempering bins', 'Roller mills', 'Plansifters & purifiers', 'Flour blending & storage bins', 'Packing (bags, bulk tankers)', 'Bran pelletiser'],
    costBasisNote: 'Delivered equipment ≈ USD 13 M for 100,000 t/yr flour. Engineering estimate. Silo storage for strategic reserves adds cost.',
    landAreaRef: 40000, landScaleExponent: 0.6, landClass: 'medium',
    rawMaterials: [{ name: 'Milling wheat', qtyPerUnit: 1.33, unit: 't', price: 148.4, importedShare: 1, basis: 'World Bank US HRW wheat Sep 2026 USD 347/t × 0.3845 = OMR 133.4/t, plus ≈ OMR 15/t freight and port charges (estimate). 75% extraction → 1.33 t wheat per t flour.' }],
    electricityKwhPerUnit: 75, electricityTariff: 'nonres', waterM3PerUnit: 0.05, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 2, packagingPerUnit: 6, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [{ name: 'Bran & pollard (animal feed)', qtyPerUnit: 0.31, unit: 't', price: 60, basis: 'Feed-grade bran ≈ OMR 60/t (estimate; World Bank soybean meal USD 447/t is a protein-feed ceiling).' }],
    price: 230, priceRange: [180, 300], priceBasis: 'Bulk bakery flour ≈ OMR 230/t ex-mill (estimate). Flour and bread prices in Oman are influenced by government support – check the current pricing rules with the Ministry of Commerce, Industry and Investment Promotion.', priceKind: 'producer (ex-works)', salesFraction: 0.95,
    labourRef: [L('Mill manager', 1, 2500, true), L('Head miller & QC', 6, 1000, true), L('Operators', 30, 400, true), L('Maintenance', 10, 450, false), L('Logistics, sales & admin', 15, 600, true)], labourScaleExponent: 0.35,
    maintenancePct: 0.025, insurancePct: 0.005, adminPctOfLabour: 0.2, licencesAnnual: 10000, marketingPctRevenue: 0.01,
    workingCapitalPct: 0.2, startupPct: 0.02, salvagePct: 0.05, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Roller milling with plansifters', trl: 9, selected: true, pros: 'Standard, high yield', cons: 'Imported wheat exposure' },
      { name: 'Stone milling (whole-wheat niche)', trl: 9, pros: 'Premium product', cons: 'Small scale' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'ship', label: 'Wheat vessel / port', symbol: 'feed', col: 0, row: 1 }, { id: 'silo', label: 'Grain silos', symbol: 'silo', col: 1, row: 1, equipment: 'S-101' },
      { id: 'clean', label: 'Cleaning & sorting', symbol: 'filter', col: 2, row: 1, equipment: 'F-201' }, { id: 'temp', label: 'Tempering', symbol: 'mixer', col: 3, row: 1, equipment: 'M-301' },
      { id: 'roll', label: 'Roller mills', symbol: 'crusher', col: 4, row: 1, equipment: 'X-401' }, { id: 'sift', label: 'Plansifters', symbol: 'filter', col: 5, row: 1, equipment: 'F-402' },
      { id: 'bin', label: 'Flour bins', symbol: 'silo', col: 6, row: 1, equipment: 'S-501' }, { id: 'pack', label: 'Packing', symbol: 'package', col: 7, row: 1 }, { id: 'cust', label: 'Bakeries & retail', symbol: 'customer', col: 8, row: 1 },
      { id: 'bran', label: 'Bran → feed', symbol: 'product', col: 5, row: 2 }, { id: 'scr', label: 'Screenings', symbol: 'waste', col: 2, row: 2 },
    ], edges: [
      { from: 'ship', to: 'silo' }, { from: 'silo', to: 'clean' }, { from: 'clean', to: 'temp' }, { from: 'temp', to: 'roll' }, { from: 'roll', to: 'sift' }, { from: 'sift', to: 'roll', label: 'Re-grind' },
      { from: 'sift', to: 'bin' }, { from: 'bin', to: 'pack' }, { from: 'pack', to: 'cust' }, { from: 'sift', to: 'bran', label: 'By-product' }, { from: 'clean', to: 'scr', kind: 'waste' },
    ] },
    materialBalanceNote: '1.33 t wheat → 1.00 t flour + 0.31 t bran/pollard + 0.02 t screenings and moisture loss (75% extraction).',
    energyNote: 'Electricity ≈ 75 kWh per tonne of flour (roller mills, pneumatic conveying).',
    wastes: ['Screenings and dust'], environment: ['Dust emissions – bag filters'], safety: ['Dust explosion risk (ATEX zones)', 'Silo entry', 'Food safety and flour fortification rules'],
    integration: ['Port-side location (Sohar, Salalah) cuts grain handling cost', 'Bran to local feed mills and poultry farms'],
    marketNotes: { demand: 'Staple food; demand follows population. Strategic food-reserve policy favours local milling.', competitors: 'Oman Flour Mills, Salalah Mills, imports.', customers: 'Bakeries, food manufacturers, households.', channels: 'Bulk tankers, 50 kg and retail bags.', importExport: 'Wheat is imported; flour can be exported to the region.', seasonality: 'Ramadan peak.', risks: 'World wheat prices, government price regulation, thin milling margins.' },
    preferredLocations: ['sohar_fz', 'salalah_fz', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
  {
    id: 'urea_plant', name: 'Ammonia–urea fertiliser complex (natural gas → granular urea)', nameAr: 'مجمع الأمونيا واليوريا', sector: 'Fertilisers – nitrogen', kind: 'process',
    keywords: ['urea', 'fertiliser', 'fertilizer', 'nitrogen fertiliser', 'granular urea', 'ammonia urea', 'omifco', 'يوريا', 'سماد', 'أسمدة'],
    unit: 't', unitLong: 'tonnes granular urea', capacityRef: 1_300_000, capacityRange: [300_000, 4_000_000], operatingHours: 8000, utilisation: 0.92, rampUp: [0.8, 0.92], constructionYears: 3, capexPhasing: [0.25, 0.45, 0.3], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 315_000_000, scaleExponent: 0.7, maxTrainCapacity: 1_400_000, importedEquipmentShare: 0.85,
    equipmentList: ['Gas desulphurisation', 'Primary & secondary reformers', 'CO shift, CO₂ removal, methanation', 'Synthesis-gas compressor', 'Ammonia converter & refrigeration', 'Urea synthesis (stripping) & recirculation', 'Evaporation & granulation unit', 'Bagging and bulk urea storage', 'Utilities: power, steam, seawater cooling', 'Product jetty / conveyor'],
    costBasisNote: 'Installed cost set so that one 1.3 Mt/yr ammonia–urea train costs ≈ USD 1.0 bn including owner’s costs and contingency: OMIFCO’s third-train estimate “around US$1bn” for ≈ 1.3 Mt/yr urea (Zawya). The original OMIFCO complex (2 trains, 1.65 Mt/yr urea + 0.24 Mt/yr ammonia, with power, cooling and jetty) cost ≈ USD 1 bn in 2006. 0.7 scale exponent; above ≈ 1.4 Mt/yr the plant is built as parallel trains. AACE Class 5.',
    landAreaRef: 1_000_000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [],
    electricityKwhPerUnit: 20, electricityTariff: 'crt', waterM3PerUnit: 1.5, gasMMBtuPerUnit: 22, fuelLPerUnit: 0, consumablesPerUnit: 2.5, packagingPerUnit: 0, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [],
    price: 156.7, priceDp: 'commodity.urea', priceRange: [115.4, 230.7], priceBasis: 'World Bank Pink Sheet urea USD 407.5/t (Sep 2026 average) × 0.3845. Low USD 300/t, high USD 600/t (recent cycle range, estimate). Middle East granular urea trades close to this benchmark; confirm with Argus/CRU.', priceKind: 'commodity benchmark', salesFraction: 0.98,
    labourRef: [L('Plant manager', 1, 5000, true), L('Process, mechanical & instrument engineers', 30, 1800, true), L('Shift operators (5 shifts)', 120, 750, true), L('Maintenance technicians', 80, 600, false), L('Lab & QC', 12, 900, true), L('HSE, logistics & admin', 40, 900, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.025, insurancePct: 0.006, adminPctOfLabour: 0.3, licencesAnnual: 150000, marketingPctRevenue: 0.01,
    workingCapitalPct: 0.08, startupPct: 0.03, salvagePct: 0.03, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Steam-methane reforming ammonia + CO₂-stripping urea (Stamicarbon / Saipem) with fluid-bed granulation', trl: 9, selected: true, pros: 'Proven in the Gulf (OMIFCO, SABIC, QAFCO); uses process CO₂ from the ammonia unit', cons: 'Gas-intensive; CO₂ emissions from reforming' },
      { name: 'Autothermal reforming (ATR) single-train mega plant', trl: 9, pros: 'Lower cost per tonne above ~3,500 t/d ammonia; easier carbon capture (blue ammonia)', cons: 'Needs an oxygen plant' },
      { name: 'Green hydrogen ammonia + urea with captured CO₂', trl: 7, pros: 'Low-carbon product for premium buyers', cons: 'Needs a CO₂ source; much higher cost today' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'gas', label: 'Natural gas', symbol: 'feed', col: 0, row: 1 },
      { id: 'ds', label: 'Desulphuriser', symbol: 'reactor', col: 1, row: 1, equipment: 'R-101' },
      { id: 'ref', label: 'Primary / secondary reformer', symbol: 'furnace', col: 2, row: 1, equipment: 'F-102' },
      { id: 'sh', label: 'CO shift & CO₂ removal', symbol: 'column', col: 3, row: 1, equipment: 'C-201' },
      { id: 'syn', label: 'Syngas compressor', symbol: 'compressor', col: 4, row: 1, equipment: 'K-301' },
      { id: 'nh3', label: 'Ammonia converter', symbol: 'reactor', col: 5, row: 1, equipment: 'R-302' },
      { id: 'ur', label: 'Urea synthesis (stripper)', symbol: 'reactor', col: 6, row: 1, equipment: 'R-401' },
      { id: 'ev', label: 'Evaporation', symbol: 'hx', col: 7, row: 1, equipment: 'E-402' },
      { id: 'gr', label: 'Granulator', symbol: 'dryer', col: 8, row: 1, equipment: 'G-403' },
      { id: 'st', label: 'Bulk urea storage', symbol: 'silo', col: 9, row: 1, equipment: 'S-501' },
      { id: 'prod', label: 'Urea to ship', symbol: 'product', col: 10, row: 1 },
      { id: 'co2', label: 'CO₂ to urea', symbol: 'compressor', col: 5, row: 2, equipment: 'K-202' },
      { id: 'air', label: 'Process air', symbol: 'feed', col: 1, row: 0 },
      { id: 'sw', label: 'Seawater cooling', symbol: 'utility', col: 4, row: 0 },
    ], edges: [
      { from: 'gas', to: 'ds' }, { from: 'ds', to: 'ref' }, { from: 'air', to: 'ref', label: 'N₂ source' }, { from: 'ref', to: 'sh', label: 'Syngas' }, { from: 'sh', to: 'syn', label: 'H₂ + N₂' },
      { from: 'syn', to: 'nh3' }, { from: 'nh3', to: 'ur', label: 'NH₃' }, { from: 'sh', to: 'co2', label: 'CO₂' }, { from: 'co2', to: 'ur' }, { from: 'ur', to: 'ev', label: 'Urea solution' },
      { from: 'ev', to: 'gr', label: 'Urea melt' }, { from: 'gr', to: 'st' }, { from: 'st', to: 'prod' }, { from: 'sw', to: 'nh3', kind: 'utility' },
    ] },
    materialBalanceNote: '2 NH₃ + CO₂ → CO(NH₂)₂ + H₂O. 0.57 t NH₃ and 0.74 t CO₂ per t urea (stoichiometric 0.567 / 0.733). Reforming CO₂ covers the urea CO₂ need.',
    energyNote: 'Natural gas ≈ 22 MMBtu per t urea (feed + fuel): ≈ 0.57 t NH₃ × ~31 MMBtu/t NH₃ for a modern reforming plant, plus urea synthesis and granulation steam. Engineering estimate; Gulf complexes report 20–25 MMBtu/t. Large steam system self-generates most power; purchased power ≈ 20 kWh/t.',
    wastes: ['Spent catalysts (reformer, shift, converter)', 'Process condensate (stripped and reused)', 'Granulator dust (scrubbed, recycled)'],
    environment: ['CO₂ from reformer flue gas', 'Ammonia and urea dust emissions (scrubbers)', 'NOx from reformer', 'Seawater cooling discharge'],
    safety: ['Toxic ammonia (refrigerated storage)', 'High-pressure synthesis loops', 'Flammable natural gas / hydrogen'],
    integration: ['Sell surplus ammonia', 'Blue ammonia/urea with CO₂ capture', 'Supply AdBlue (urea solution) and UAN locally'],
    marketNotes: { demand: 'Urea is the world’s most-used nitrogen fertiliser (India, Brazil, US, Southeast Asia).', competitors: 'OMIFCO and Sohar (Oman), SABIC/Ma’aden (KSA), QAFCO (Qatar), Fertiglobe (UAE/Egypt).', customers: 'Government tenders (India), traders, distributors.', channels: 'Bulk vessels under term contracts and tenders.', importExport: 'Oman exports urea to more than a dozen countries (OMIFCO).', seasonality: 'Northern-hemisphere spring and India kharif season drive prices.', risks: 'Gas allocation and price, urea price cycle, Indian tender timing, carbon border taxes.' },
    preferredLocations: ['sur', 'sohar_fz', 'duqm', 'salalah_fz'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'methanol_plant', name: 'Methanol plant (natural gas steam reforming)', nameAr: 'مصنع الميثانول', sector: 'Petrochemicals – methanol', kind: 'process',
    keywords: ['methanol', 'meoh', 'methyl alcohol', 'gas to methanol', 'ميثانول'],
    unit: 't', unitLong: 'tonnes methanol (AA grade)', capacityRef: 1_000_000, capacityRange: [200_000, 5_000_000], operatingHours: 8000, utilisation: 0.92, rampUp: [0.8, 0.92], constructionYears: 3, capexPhasing: [0.25, 0.45, 0.3], lifetime: 25,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 276_800_000, scaleExponent: 0.7, maxTrainCapacity: 1_800_000, importedEquipmentShare: 0.85,
    equipmentList: ['Gas desulphurisation & saturator', 'Steam reformer (or combined reforming)', 'Heat recovery & syngas cooling', 'Syngas compressor', 'Methanol synthesis reactor & loop', 'Distillation (topping, refining columns)', 'Methanol storage tanks', 'Utilities: steam, power, cooling water', 'Loading jetty'],
    costBasisNote: 'Installed (EPC) cost from the Salalah Methanol plant: EPC contract ≈ USD 720 M for ≈ 3,000 t/d ≈ 1 Mt/yr (Zawya, 2009; project reported as USD 900 M including owner’s costs). Owner’s costs and contingency are added by the installed-cost factors. No cost escalation since 2009 is applied, so today’s cost is likely higher – low confidence; replace with a licensor/EPC budget quote. 0.7 scale exponent.',
    landAreaRef: 300_000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [],
    electricityKwhPerUnit: 30, electricityTariff: 'crt', waterM3PerUnit: 2.5, gasMMBtuPerUnit: 31, fuelLPerUnit: 0, consumablesPerUnit: 3, packagingPerUnit: 0, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [],
    price: 143.4, priceDp: 'commodity.methanol_me', priceRange: [126.9, 284.5], priceBasis: 'Middle East methanol spot USD 373/t (Intratec, May 2026) × 0.3845. Low USD 330/t (Methanex China posted, Jan 2026); high USD 740/t (Methanex Asia posted, Apr 2026). Highly volatile – confirm with Argus/ICIS.', priceKind: 'commodity benchmark', salesFraction: 0.98,
    labourRef: [L('Plant manager', 1, 5000, true), L('Engineers', 20, 1800, true), L('Shift operators (5 shifts)', 70, 750, true), L('Maintenance technicians', 40, 600, false), L('Lab & QC', 8, 900, true), L('HSE, logistics & admin', 25, 900, true)], labourScaleExponent: 0.25,
    maintenancePct: 0.025, insurancePct: 0.006, adminPctOfLabour: 0.3, licencesAnnual: 120000, marketingPctRevenue: 0.01,
    workingCapitalPct: 0.08, startupPct: 0.03, salvagePct: 0.03, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Steam methane reforming + low-pressure synthesis (Johnson Matthey / Topsoe / Air Liquide-Lurgi)', trl: 9, selected: true, pros: 'Proven (Salalah Methanol); simple', cons: 'Higher gas use than combined reforming' },
      { name: 'Combined / autothermal reforming mega-methanol', trl: 9, pros: 'Lower gas and capex per tonne above ~5,000 t/d', cons: 'Oxygen plant required' },
      { name: 'Low-carbon methanol (captured CO₂ + green H₂)', trl: 7, pros: 'Marine fuel premium market', cons: 'Much higher cost today' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'gas', label: 'Natural gas', symbol: 'feed', col: 0, row: 1 },
      { id: 'ds', label: 'Desulphuriser / saturator', symbol: 'reactor', col: 1, row: 1, equipment: 'R-101' },
      { id: 'ref', label: 'Steam reformer', symbol: 'furnace', col: 2, row: 1, equipment: 'F-201' },
      { id: 'hr', label: 'Heat recovery', symbol: 'hx', col: 3, row: 1, equipment: 'E-202' },
      { id: 'cmp', label: 'Syngas compressor', symbol: 'compressor', col: 4, row: 1, equipment: 'K-301' },
      { id: 'syn', label: 'Methanol converter', symbol: 'reactor', col: 5, row: 1, equipment: 'R-302' },
      { id: 'sep', label: 'Crude methanol separator', symbol: 'separator', col: 6, row: 1, equipment: 'V-303' },
      { id: 'dist', label: 'Distillation', symbol: 'column', col: 7, row: 1, equipment: 'C-401' },
      { id: 'tk', label: 'Methanol storage', symbol: 'tank', col: 8, row: 1, equipment: 'TK-501' },
      { id: 'prod', label: 'Methanol to ship', symbol: 'product', col: 9, row: 1 },
      { id: 'purge', label: 'Purge gas to reformer fuel', symbol: 'utility', col: 5, row: 2 },
    ], edges: [
      { from: 'gas', to: 'ds' }, { from: 'ds', to: 'ref' }, { from: 'ref', to: 'hr', label: 'Syngas' }, { from: 'hr', to: 'cmp' }, { from: 'cmp', to: 'syn' }, { from: 'syn', to: 'sep' },
      { from: 'sep', to: 'syn', label: 'Recycle' }, { from: 'sep', to: 'dist', label: 'Crude MeOH' }, { from: 'dist', to: 'tk' }, { from: 'tk', to: 'prod' }, { from: 'sep', to: 'purge', kind: 'utility' },
    ] },
    materialBalanceNote: 'CH₄ + H₂O → CO + 3H₂; CO + 2H₂ → CH₃OH. Stoichiometric gas need ≈ 0.5 t CH₄ per t methanol; with fuel ≈ 29–33 GJ/t total.',
    energyNote: 'Natural gas ≈ 31 MMBtu per t methanol (feed + fuel, modern SMR, engineering estimate). Salalah’s gas allocation of ≈ 4 million Sm³/day for ≈ 3,000 t/d implies more, possibly a design margin. Steam turbines drive the compressors; purchased power ≈ 30 kWh/t.',
    wastes: ['Spent reforming and synthesis catalysts', 'Fusel oil (burned as fuel)', 'Process water (treated, reused)'],
    environment: ['CO₂ from reformer flue gas', 'NOx', 'Methanol vapour from storage (vapour recovery)'],
    safety: ['Flammable, toxic methanol', 'Hydrogen-rich syngas at high pressure', 'Fired heater hazards'],
    integration: ['Downstream formaldehyde, acetic acid, MTBE, methanol-to-olefins', 'Marine fuel bunkering at Duqm/Salalah'],
    marketNotes: { demand: 'Formaldehyde, olefins (MTO, China), acetic acid, MTBE, fuel blending, marine fuel.', competitors: 'OQ Salalah Methanol and Sohar (Oman), SABIC (KSA), Qatar Fuel Additives, Iran.', customers: 'Chinese and Indian importers, traders.', channels: 'Chemical tankers under term contracts.', importExport: 'Oman is a methanol exporter.', seasonality: 'Chinese MTO operating rates and gas curtailments drive prices.', risks: 'Price volatility, gas allocation, competition from low-cost Iranian supply.' },
    preferredLocations: ['salalah_fz', 'sohar_fz', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'cement_plant', name: 'Cement plant (clinker kiln + grinding)', nameAr: 'مصنع إسمنت', sector: 'Construction materials – cement', kind: 'process',
    keywords: ['cement', 'clinker', 'portland', 'kiln', 'opc', 'إسمنت', 'اسمنت', 'كلنكر'],
    unit: 't', unitLong: 'tonnes cement', capacityRef: 3_900_000, capacityRange: [500_000, 6_000_000], operatingHours: 7920, utilisation: 0.85, rampUp: [0.7, 0.85], constructionYears: 3, capexPhasing: [0.3, 0.45, 0.25], lifetime: 30,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 115_350_000, scaleExponent: 0.7, maxTrainCapacity: 4_000_000, importedEquipmentShare: 0.8,
    equipmentList: ['Limestone quarry & crusher', 'Pre-blending stockpile', 'Raw mill (vertical roller mill)', 'Homogenising silo', 'Preheater tower with precalciner', 'Rotary kiln & clinker cooler', 'Clinker silo', 'Cement mills', 'Cement silos, packing & bulk loading', 'Bag filters, coal/gas firing system'],
    costBasisNote: 'Installed cost from Oman Cement’s new 10,000 t/d clinker line: USD 300 M (Oman Observer / Global Cement, 2021) ≈ 3.3 Mt/yr clinker ≈ 3.9 Mt/yr cement at a 0.85 clinker factor. That was a brownfield line at an existing plant (quarry, utilities and offices already there), so a greenfield plant would cost more – owner’s costs and contingency are added. 0.7 scale exponent. AACE Class 5.',
    landAreaRef: 600_000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [
      { name: 'Limestone, clay & correctives (quarried)', qtyPerUnit: 1.35, unit: 't', price: 2.5, importedShare: 0, basis: 'Raw meal ≈ 1.55 t per t clinker × 0.85 clinker factor; quarrying and haulage ≈ OMR 2.5/t (engineering estimate; own quarry).' },
      { name: 'Gypsum', qtyPerUnit: 0.04, unit: 't', price: 12, importedShare: 0, basis: 'About 4 % of cement; Oman has gypsum deposits. Price is an estimate.' },
    ],
    electricityKwhPerUnit: 100, electricityTariff: 'crt', waterM3PerUnit: 0.3, gasMMBtuPerUnit: 2.75, fuelLPerUnit: 0, consumablesPerUnit: 1.5, packagingPerUnit: 0.8, transportTonnesPerUnit: 1, market: 'domestic',
    byProducts: [],
    price: 20.3, priceDp: 'market.cement_oman', priceRange: [17, 25], priceBasis: 'Average realised price ≈ OMR 20.3/t: Oman Cement Company 2025 revenue OMR 69.85 M (StockAnalysis) ÷ 3.45 Mt sold (3.39 Mt cement + 0.06 Mt clinker, CemNet). Mix of bagged and bulk, ex-works and delivered. Range is an estimate.', priceKind: 'producer (ex-works)', salesFraction: 0.95,
    labourRef: [L('Plant manager', 1, 4000, true), L('Engineers', 15, 1500, true), L('Kiln & mill operators (5 shifts)', 60, 650, true), L('Maintenance technicians', 50, 500, false), L('Quarry & logistics', 40, 450, false), L('Lab, HSE & admin', 30, 750, true)], labourScaleExponent: 0.3,
    maintenancePct: 0.035, insurancePct: 0.005, adminPctOfLabour: 0.25, licencesAnnual: 80000, marketingPctRevenue: 0.015,
    workingCapitalPct: 0.12, startupPct: 0.03, salvagePct: 0.03, vatMode: 'recoverable', hazardous: false,
    technologies: [
      { name: 'Dry process, 5–6 stage preheater with precalciner', trl: 9, selected: true, pros: 'Lowest fuel use (≈ 3.1–3.4 GJ/t clinker), large single lines', cons: 'High capex' },
      { name: 'Waste-heat recovery power', trl: 9, pros: 'Covers ~25–30 % of power needs', cons: 'Extra capex' },
      { name: 'Alternative fuels (RDF, tyres) and limestone calcined clay cement (LC3)', trl: 8, pros: 'Lower CO₂ and fuel cost', cons: 'Supply chain and product approval' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'q', label: 'Quarry', symbol: 'feed', col: 0, row: 1 },
      { id: 'cr', label: 'Crusher', symbol: 'crusher', col: 1, row: 1, equipment: 'CR-101' },
      { id: 'rm', label: 'Raw mill', symbol: 'crusher', col: 2, row: 1, equipment: 'RM-201' },
      { id: 'hs', label: 'Homogenising silo', symbol: 'silo', col: 3, row: 1, equipment: 'S-202' },
      { id: 'ph', label: 'Preheater / calciner', symbol: 'column', col: 4, row: 1, equipment: 'PH-301' },
      { id: 'k', label: 'Rotary kiln', symbol: 'furnace', col: 5, row: 1, equipment: 'K-302' },
      { id: 'cc', label: 'Clinker cooler', symbol: 'cooler', col: 6, row: 1, equipment: 'CC-303' },
      { id: 'cs', label: 'Clinker silo', symbol: 'silo', col: 7, row: 1, equipment: 'S-401' },
      { id: 'cm', label: 'Cement mill', symbol: 'crusher', col: 8, row: 1, equipment: 'CM-402' },
      { id: 'pk', label: 'Silos & packing', symbol: 'package', col: 9, row: 1, equipment: 'P-501' },
      { id: 'cu', label: 'Customers (bulk & bags)', symbol: 'truck', col: 10, row: 1 },
      { id: 'gy', label: 'Gypsum', symbol: 'feed', col: 8, row: 0 },
      { id: 'fuel', label: 'Natural gas', symbol: 'utility', col: 5, row: 0 },
      { id: 'bf', label: 'Bag filter / stack', symbol: 'waste', col: 4, row: 2 },
    ], edges: [
      { from: 'q', to: 'cr' }, { from: 'cr', to: 'rm' }, { from: 'rm', to: 'hs', label: 'Raw meal' }, { from: 'hs', to: 'ph' }, { from: 'ph', to: 'k' }, { from: 'k', to: 'cc', label: 'Clinker 1,450 °C' },
      { from: 'cc', to: 'cs' }, { from: 'cs', to: 'cm' }, { from: 'gy', to: 'cm' }, { from: 'cm', to: 'pk' }, { from: 'pk', to: 'cu' }, { from: 'fuel', to: 'k', kind: 'utility' }, { from: 'ph', to: 'bf', kind: 'waste' },
    ] },
    materialBalanceNote: 'CaCO₃ → CaO + CO₂. ≈ 1.55 t raw meal per t clinker; cement = 85 % clinker + 4 % gypsum + additives.',
    energyNote: 'Kiln fuel ≈ 3.2 GJ/t clinker × 0.85 ≈ 2.75 MMBtu per t cement (natural gas). Power ≈ 100 kWh/t cement (grinding dominates). Engineering estimates typical of modern dry-process plants.',
    wastes: ['Kiln dust (recycled)', 'Bypass dust'], environment: ['CO₂ (≈ 0.8 t/t clinker, half from limestone)', 'Dust (bag filters)', 'NOx', 'Quarry rehabilitation'],
    safety: ['Hot clinker and kiln burns', 'Dust exposure', 'Quarry blasting', 'Confined spaces in silos'],
    integration: ['Supply ready-mix and block plants', 'Use waste-heat power', 'Co-process waste as fuel'],
    marketNotes: { demand: 'Driven by Omani construction, infrastructure and housing; Oman Cement sold 3.39 Mt in 2025.', competitors: 'Oman Cement, Raysut Cement, imports (UAE).', customers: 'Ready-mix plants, contractors, block factories, traders.', channels: 'Bulk tankers and bagged cement by truck; export by sea.', importExport: 'Oman historically imported part of its cement; new lines aim at self-sufficiency.', seasonality: 'Lower in summer heat and Ramadan.', risks: 'Overcapacity in the GCC, price controls, energy price, carbon costs.' },
    preferredLocations: ['rusayl', 'sohar_ic', 'salalah_fz', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: false, engineering: true },
  },
  {
    id: 'aluminium_smelter', name: 'Primary aluminium smelter (Hall–Héroult, gas-fired captive power)', nameAr: 'مصهر الألمنيوم الأولي', sector: 'Metals – aluminium', kind: 'process',
    keywords: ['aluminium', 'aluminum', 'smelter', 'potline', 'alumina', 'hall heroult', 'ألمنيوم', 'المنيوم', 'مصهر'],
    unit: 't', unitLong: 'tonnes primary aluminium', capacityRef: 360_000, capacityRange: [100_000, 1_200_000], operatingHours: 8760, utilisation: 0.95, rampUp: [0.6, 0.95], constructionYears: 3, capexPhasing: [0.25, 0.45, 0.3], lifetime: 30,
    capexBasis: 'installed', factorPreset: 'installedProcess', equipmentCostRef: 756_400_000, scaleExponent: 0.8, maxTrainCapacity: 600_000, importedEquipmentShare: 0.85,
    equipmentList: ['Reduction potline (≈ 360 AP35 pots)', 'Carbon plant: green anode, baking furnace, rodding', 'Gas treatment centres (fume scrubbing)', 'Casthouse: holding furnaces, ingot casting', 'Rectifiers & substations', 'Alumina & coke storage, port unloading', 'Gas-fired captive power plant'],
    costBasisNote: 'Installed cost from Sohar Aluminium: USD 2.4 bn for 360,000 t/yr (Zawya, 2009; Bechtel lists 375,000 t/yr). The scope of that figure may include the smelter’s own power plant – not confirmed by the sources read. Installed cost is set so the total plant cost (with owner’s costs) is ≈ USD 2.4 bn; 2008 prices, no escalation applied. 0.8 scale exponent. Low confidence.',
    landAreaRef: 2_000_000, landScaleExponent: 0.6, landClass: 'heavy',
    rawMaterials: [
      { name: 'Alumina (smelter grade)', qtyPerUnit: 1.93, unit: 't', price: 151.7, importedShare: 1, dp: 'commodity.alumina', basis: 'Alumina USD 394.5/t FOB Western Australia (SMM, Oct 2026) × 0.3845; ≈ 1.93 t alumina per t aluminium (stoichiometric 1.89). Freight to Oman not included.' },
      { name: 'Calcined petroleum coke + pitch (anodes)', qtyPerUnit: 0.42, unit: 't', price: 190, importedShare: 0.8, basis: 'Net anode use ≈ 0.42 t per t Al; coke/pitch blend ≈ OMR 190/t (engineering estimate). Verify with supplier quotes.' },
    ],
    electricityKwhPerUnit: 300, electricityTariff: 'crt', waterM3PerUnit: 3, gasMMBtuPerUnit: 100, fuelLPerUnit: 5, consumablesPerUnit: 25, packagingPerUnit: 0, transportTonnesPerUnit: 1, market: 'export',
    byProducts: [],
    price: 1262.3, priceDp: 'commodity.aluminium', priceRange: [923, 1500], priceBasis: 'LME aluminium USD 3,283/t (World Bank Pink Sheet, Sep 2026) × 0.3845. Regional premiums for ingot/billet are extra (not included). Low USD 2,400/t, high USD 3,900/t (estimate).', priceKind: 'commodity benchmark', salesFraction: 0.99,
    labourRef: [L('Plant manager', 1, 6000, true), L('Engineers', 60, 1800, true), L('Potline & casthouse operators (5 shifts)', 400, 700, true), L('Carbon plant operators', 120, 650, true), L('Maintenance technicians', 200, 600, false), L('HSE, lab, logistics & admin', 120, 900, true)], labourScaleExponent: 0.3,
    maintenancePct: 0.025, insurancePct: 0.005, adminPctOfLabour: 0.25, licencesAnnual: 200000, marketingPctRevenue: 0.005,
    workingCapitalPct: 0.12, startupPct: 0.04, salvagePct: 0.03, vatMode: 'recoverable', hazardous: true,
    technologies: [
      { name: 'Prebake point-feed cells (AP35-class, ≈ 350 kA)', trl: 9, selected: true, pros: 'Used at Sohar; ≈ 13–14 MWh DC per tonne', cons: 'Very power-intensive; PFC emissions on anode effects' },
      { name: 'High-amperage cells (AP60 / DX+ Ultra, 450–600 kA)', trl: 9, pros: 'Fewer pots, lower cost per tonne', cons: 'Licensor-specific' },
      { name: 'Inert anodes (ELYSIS)', trl: 7, pros: 'No direct CO₂ from anodes', cons: 'Not yet commercial at scale' },
    ],
    pfd: { diagramType: 'PFD', nodes: [
      { id: 'al2o3', label: 'Alumina (ship)', symbol: 'feed', col: 0, row: 1 },
      { id: 'silo', label: 'Alumina silos', symbol: 'silo', col: 1, row: 1, equipment: 'S-101' },
      { id: 'gtc', label: 'Gas treatment centre', symbol: 'filter', col: 2, row: 0, equipment: 'GTC-201' },
      { id: 'pot', label: 'Reduction potline', symbol: 'electrolyser', col: 3, row: 1, equipment: 'PL-301' },
      { id: 'coke', label: 'Coke & pitch', symbol: 'feed', col: 1, row: 2 },
      { id: 'anode', label: 'Carbon plant (anodes)', symbol: 'furnace', col: 2, row: 2, equipment: 'CP-401' },
      { id: 'cast', label: 'Casthouse', symbol: 'furnace', col: 4, row: 1, equipment: 'CH-501' },
      { id: 'prod', label: 'Ingots / billets to market', symbol: 'product', col: 5, row: 1 },
      { id: 'pp', label: 'Gas-fired power plant', symbol: 'utility', col: 3, row: 0, equipment: 'PP-601' },
      { id: 'gas', label: 'Natural gas', symbol: 'feed', col: 2, row: 3 },
    ], edges: [
      { from: 'al2o3', to: 'silo' }, { from: 'silo', to: 'gtc', label: 'Fresh alumina' }, { from: 'gtc', to: 'pot', label: 'Reacted alumina' }, { from: 'pot', to: 'gtc', kind: 'waste', label: 'Pot fumes (HF)' },
      { from: 'coke', to: 'anode' }, { from: 'anode', to: 'pot', label: 'Baked anodes' }, { from: 'pot', to: 'cast', label: 'Liquid Al' }, { from: 'cast', to: 'prod' },
      { from: 'gas', to: 'pp', kind: 'utility' }, { from: 'pp', to: 'pot', kind: 'energy', label: 'DC power' },
    ] },
    materialBalanceNote: '2 Al₂O₃ + 3 C → 4 Al + 3 CO₂. ≈ 1.93 t alumina, 0.42 t net carbon and ≈ 20 kg AlF₃ per t aluminium.',
    energyNote: 'Smelting ≈ 13.5–14.5 MWh per t. Modelled as captive gas-fired power: ≈ 100 MMBtu gas per t (≈ 14 MWh at ≈ 7 MMBtu/MWh for a combined-cycle plant), plus ≈ 300 kWh/t bought from the grid. Engineering estimates; the power plant capital is assumed inside the Sohar reference cost.',
    wastes: ['Spent pot lining (hazardous, needs treatment)', 'Dross from casthouse', 'Anode butts (recycled)'],
    environment: ['Fluoride emissions (HF) – dry scrubbing', 'PFCs from anode effects', 'CO₂ from anodes and power', 'Spent pot lining disposal'],
    safety: ['Molten metal explosions with water', 'Strong magnetic fields', 'Heat stress', 'High-voltage DC'],
    integration: ['Downstream rolling, extrusion, cables (Sohar cluster)', 'Supply liquid metal to neighbours', 'Low-carbon aluminium with renewable power'],
    marketNotes: { demand: 'Construction, transport, packaging, power cables; GCC is a major exporter.', competitors: 'Sohar Aluminium (Oman), EGA (UAE), Ma’aden (KSA), Alba (Bahrain), Qatalum.', customers: 'Downstream fabricators, traders, automotive and packaging makers.', channels: 'Term contracts priced on LME + regional premium.', importExport: 'Alumina is imported; metal is exported or sold to local downstream plants.', seasonality: 'Limited.', risks: 'LME price, alumina cost spikes, gas allocation for power, carbon border taxes (EU CBAM).' },
    preferredLocations: ['sohar_fz', 'sohar_ic', 'duqm'],
    enabledPages: { pfd: true, layout: true, renewable: true, engineering: true },
  },
];

export function findTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/** Deterministic keyword classifier (works offline; the AI classifier refines or overrides it). */
export function classifyByKeywords(text: string): { template: Template; score: number }[] {
  const s = ` ${text.toLowerCase()} `;
  return TEMPLATES.map((t) => {
    let score = 0;
    for (const k of t.keywords) {
      const kk = k.toLowerCase();
      if (s.includes(` ${kk} `) || s.includes(` ${kk}s `) || s.includes(`${kk},`) || s.includes(`${kk}.`)) score += kk.includes(' ') ? 3 : 2;
      else if (kk.length > 4 && s.includes(kk)) score += 1;
    }
    return { template: t, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export interface MyProduct { name: string; unit: string; price: number; capacity: number; equipmentCost: number; materialCost: number; kwhPerUnit: number; market: Template['market'] }

/**
 * Offline "define my own product": a new archetype from a base industry with the user's own figures.
 * Per-unit utilities and packaging of the base are dropped (they are in the base's units); the user's
 * material cost and electricity replace them. Staff, cost factors and the diagram come from the base.
 */
export function buildUserTemplate(base: Template, p: MyProduct): Template {
  const cap = Math.max(1, p.capacity);
  const imported = base.rawMaterials.length ? base.rawMaterials.reduce((s, r) => s + r.importedShare, 0) / base.rawMaterials.length : 0.5;
  return {
    ...base,
    id: `user_${Date.now().toString(36)}`,
    name: p.name.trim() || 'My product',
    nameAr: p.name.trim() || base.nameAr,
    keywords: [],
    unit: p.unit.trim() || 'unit',
    unitLong: p.unit.trim() || 'units',
    capacityRef: cap,
    capacityRange: [cap * 0.1, cap * 10],
    pvMWpRef: undefined,
    kind: base.kind === 'energy' ? 'process' : base.kind,
    equipmentCostRef: Math.max(0, p.equipmentCost),
    costBasisNote: `Delivered equipment cost entered by the user for ${cap.toLocaleString()} ${p.unit}/yr.`,
    rawMaterials: p.materialCost > 0 ? [{ name: 'Materials & inputs (your figure)', qtyPerUnit: 1, unit: `per ${p.unit}`, price: p.materialCost, importedShare: imported, basis: 'Entered by the user.' }] : [],
    electricityKwhPerUnit: Math.max(0, p.kwhPerUnit),
    waterM3PerUnit: 0, gasMMBtuPerUnit: 0, fuelLPerUnit: 0, consumablesPerUnit: 0, packagingPerUnit: 0, transportTonnesPerUnit: 0,
    byProducts: [],
    market: p.market,
    price: p.price,
    priceRange: [p.price * 0.7, p.price * 1.3],
    priceBasis: 'Selling price entered by the user.',
    taxRegime: undefined,
    materialBalanceNote: 'Not available for a user-defined product – add your own mass balance.',
    energyNote: `Electricity ${p.kwhPerUnit} kWh per ${p.unit} (your figure).`,
    aiGenerated: undefined,
    userDefined: { at: new Date().toISOString(), baseTemplateId: base.id },
  };
}
