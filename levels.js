import * as level4 from './level4.js';
import * as tutorial from './level0.js';
import * as level1 from './level1.js';
import * as level2 from './level2.js';
import * as level3 from './level3.js';

// Position in der Liste = Levelnummer. Bestehende Einträge nicht umsortieren.
export const levels=Object.freeze([tutorial,level1,level2,level3,level4]);

export * as mountains from './level0b.js';
