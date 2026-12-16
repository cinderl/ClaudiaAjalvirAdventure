import { BaseLevelScene } from './BaseLevelScene.js';
import { COUNTRYSIDE, FACTORY } from '../levels/definitions.js';

// Separate concrete scenes satisfy independent lifecycle and level identity.
export class CountrysideScene extends BaseLevelScene {
  constructor() { super('CountrysideScene', COUNTRYSIDE); }
}

export class FactoryScene extends BaseLevelScene {
  constructor() { super('FactoryScene', FACTORY); }
}
