// Realistic split of the delivered equipment cost (E) over each archetype's equipment list, and the cost-
// capacity exponent of every item. Share = % of E at the reference capacity; type → exponent (see EQUIPMENT_TYPES).
// Shares are engineering estimates of typical cost structure (the GCC split follows the NIIR machinery list);
// they replace the old equal split. qty = identical units; local = normally fabricated or built in Oman.
export type EqType = 'pump' | 'compressor' | 'fan' | 'hx' | 'boiler' | 'tank' | 'silo' | 'reactor' | 'dryer' | 'coolingtower' | 'bigcompressor' | 'six' | 'modular' | 'electrolyser' | 'fixed';
export type EqSpec = [share: number, type: EqType, qty?: number, local?: 0 | 1];
export const EQUIPMENT_SPLIT: Record<string, EqSpec[]> = {
  green_ammonia: [[58.0, 'electrolyser'], [7.0, 'six'], [5.0, 'tank'], [9.0, 'bigcompressor'], [8.0, 'six'], [4.0, 'six'], [5.0, 'tank', 1, 1], [2.0, 'six'], [2.0, 'coolingtower']],
  pp_plant: [[6.0, 'six'], [24.0, 'six'], [5.0, 'reactor'], [8.0, 'six'], [14.0, 'compressor'], [25.0, 'six'], [10.0, 'silo', 1, 1], [8.0, 'coolingtower']],
  hdpe_pipe: [[52.0, 'modular', 4], [8.0, 'six'], [12.0, 'six'], [12.0, 'six'], [7.0, 'silo', 1, 1], [3.0, 'fixed'], [6.0, 'six']],
  solar_pv: [[48.0, 'modular'], [18.0, 'modular'], [9.0, 'modular'], [18.0, 'six'], [3.0, 'fixed'], [4.0, 'six']],
  swro: [[12.0, 'six', 1, 1], [16.0, 'six'], [22.0, 'pump'], [28.0, 'modular'], [5.0, 'six'], [9.0, 'tank', 1, 1], [8.0, 'six', 1, 1]],
  greenhouse: [[40.0, 'modular'], [12.0, 'modular'], [10.0, 'modular'], [14.0, 'six'], [8.0, 'six'], [16.0, 'modular', 1, 1]],
  date_processing: [[8.0, 'six'], [14.0, 'six'], [18.0, 'modular'], [8.0, 'six'], [16.0, 'six'], [18.0, 'six'], [12.0, 'modular', 1, 1], [6.0, 'boiler']],
  fish_processing: [[12.0, 'six'], [22.0, 'modular'], [22.0, 'six'], [18.0, 'modular', 1, 1], [18.0, 'six'], [8.0, 'six']],
  concrete_blocks: [[22.0, 'six'], [42.0, 'six'], [10.0, 'modular', 1, 1], [10.0, 'six', 1, 1], [8.0, 'modular', 2], [8.0, 'silo', 2, 1]],
  pet_recycling: [[8.0, 'six'], [6.0, 'six'], [16.0, 'six'], [12.0, 'six'], [24.0, 'six'], [8.0, 'six'], [14.0, 'dryer'], [12.0, 'six']],
  cold_warehouse: [[45.0, 'modular', 1, 1], [12.0, 'modular', 1, 1], [22.0, 'six'], [10.0, 'modular', 4], [4.0, 'fixed'], [7.0, 'modular', 1, 1]],
  cafe: [[22.0, 'six'], [10.0, 'six'], [18.0, 'six'], [38.0, 'modular', 1, 1], [4.0, 'fixed'], [8.0, 'fixed', 1, 1]],
  it_services: [[45.0, 'modular'], [20.0, 'six'], [25.0, 'modular', 1, 1], [10.0, 'six']],
  lng_plant: [[3.0, 'six'], [10.0, 'six'], [5.0, 'six'], [6.0, 'six'], [14.0, 'six'], [28.0, 'bigcompressor'], [16.0, 'tank'], [10.0, 'fixed', 1, 1], [8.0, 'six']],
  sulphuric_acid: [[7.0, 'six'], [10.0, 'fan'], [6.0, 'six'], [12.0, 'boiler'], [16.0, 'six'], [7.0, 'hx'], [12.0, 'six'], [8.0, 'hx'], [6.0, 'tank', 1, 1], [12.0, 'six'], [4.0, 'six']],
  sulphur_wdg: [[8.0, 'reactor'], [18.0, 'six'], [5.0, 'tank', 1, 1], [30.0, 'dryer'], [10.0, 'dryer'], [4.0, 'six'], [7.0, 'six'], [9.0, 'six'], [6.0, 'six'], [3.0, 'fixed']],
  oil_field: [[55.0, 'modular', 1, 1], [10.0, 'modular'], [9.0, 'six', 1, 1], [12.0, 'six'], [8.0, 'six'], [3.0, 'six', 1, 1], [3.0, 'six']],
  dairy_plant: [[8.0, 'six'], [9.0, 'six'], [18.0, 'six'], [7.0, 'six'], [10.0, 'tank'], [24.0, 'six'], [5.0, 'six'], [9.0, 'modular', 1, 1], [10.0, 'six']],
  poultry_plant: [[30.0, 'modular', 1, 1], [10.0, 'modular'], [12.0, 'six'], [16.0, 'six'], [10.0, 'six'], [9.0, 'six'], [6.0, 'six'], [7.0, 'modular']],
  flour_mill: [[18.0, 'silo', 1, 1], [14.0, 'six'], [5.0, 'silo', 1, 1], [22.0, 'six'], [14.0, 'six'], [9.0, 'silo', 1, 1], [12.0, 'six'], [6.0, 'six']],
  urea_plant: [[3.0, 'six'], [18.0, 'six'], [14.0, 'six'], [11.0, 'bigcompressor'], [12.0, 'six'], [14.0, 'six'], [12.0, 'six'], [5.0, 'six', 1, 1], [8.0, 'six'], [3.0, 'fixed', 1, 1]],
  methanol_plant: [[4.0, 'six'], [26.0, 'six'], [10.0, 'hx'], [13.0, 'bigcompressor'], [15.0, 'six'], [12.0, 'six'], [6.0, 'tank', 1, 1], [10.0, 'six'], [4.0, 'fixed', 1, 1]],
  cement_plant: [[7.0, 'six'], [4.0, 'six', 1, 1], [12.0, 'six'], [4.0, 'silo', 1, 1], [16.0, 'six'], [22.0, 'six'], [4.0, 'silo', 1, 1], [14.0, 'six', 2], [9.0, 'six'], [8.0, 'six']],
  aluminium_smelter: [[45.0, 'modular'], [16.0, 'six'], [7.0, 'six'], [8.0, 'six'], [10.0, 'six'], [4.0, 'six', 1, 1], [10.0, 'six']],
  calcium_carbonate: [[1.51, 'six'], [6.41, 'six'], [5.94, 'six'], [3.02, 'silo', 1, 1], [33.64, 'six', 2], [13.85, 'six'], [11.87, 'six'], [7.86, 'six', 1, 1], [6.0, 'reactor'], [6.93, 'six'], [2.97, 'fixed']],
};
