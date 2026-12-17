/**
 * Central catalogue. New levels only need a definition and one entry here.
 * `id` is permanent save data; `scene` is the Phaser scene key.
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 'square', number: 1, name: 'The Square', shortName: 'The Square',
    scene: 'SquareScene', description: 'Dodge the storks until the exit appears',
    accent: '#ffd166', difficulty: 'Survival',
  }),
  Object.freeze({
    id: 'peacock', number: 2, name: 'Peacock Showdown', shortName: 'Peacock',
    scene: 'PeacockScene', description: 'Face the peacock and his flying feathers',
    accent: '#70e1b2', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'school', number: 3, name: 'School Showdown', shortName: 'School',
    scene: 'SchoolScene', description: 'Face the teacher and his flying books',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'bullring', number: 4, name: 'The Bullring', shortName: 'Bullring',
    scene: 'BullringScene', description: 'Jump the bulls to the sound of the band',
    accent: '#ffd166', difficulty: 'Easy',
  }),
  Object.freeze({
    id: 'home', number: 5, name: 'Showdown at Home', shortName: 'Home',
    scene: 'HomeScene', description: 'Face Mum and her flying flip-flops',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'countryside', number: 6, name: 'Ajalvir Countryside', shortName: 'Countryside',
    scene: 'CountrysideScene', description: 'Sunshine, wildflowers & a picnic adventure',
    accent: '#ffd166', difficulty: 'Gentle',
  }),
  Object.freeze({
    id: 'factory', number: 7, name: 'The Secret Factory', shortName: 'Secret Factory',
    scene: 'FactoryScene', description: 'Whirring machines & one very grumpy robot',
    accent: '#70e1b2', difficulty: 'Easy +',
  }),
]);

export function getLevel(id) {
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}

export function getLevelIndex(id) {
  const index = LEVELS.findIndex((level) => level.id === id);
  return index < 0 ? 0 : index;
}

export function getNextLevel(id) {
  return LEVELS[getLevelIndex(id) + 1] || null;
}
