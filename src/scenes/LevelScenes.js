import { BaseLevelScene } from './BaseLevelScene.js';
import { COUNTRYSIDE, FACTORY, BULLRING, SQUARE, HOME } from '../levels/definitions.js';

// Separate concrete scenes satisfy independent lifecycle and level identity.
export class CountrysideScene extends BaseLevelScene {
  constructor() { super('CountrysideScene', COUNTRYSIDE); }
}

export class FactoryScene extends BaseLevelScene {
  constructor() { super('FactoryScene', FACTORY); }
}

export class BullringScene extends BaseLevelScene {
  constructor() { super('BullringScene', BULLRING); }
}

export class SquareScene extends BaseLevelScene {
  constructor() { super('SquareScene', SQUARE); }
}

export class HomeScene extends BaseLevelScene {
  constructor() { super('HomeScene', HOME); }
}
