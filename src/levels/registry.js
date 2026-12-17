/**
 * Central catalogue. New levels only need a definition and one entry here.
 * `id` is permanent save data; `scene` is the Phaser scene key.
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 'square', number: 1, name: 'La Plaza', shortName: 'La Plaza',
    scene: 'SquareScene', description: 'Dodge the storks until the exit appears',
    accent: '#ffd166', difficulty: 'Survival',
  }),
  Object.freeze({
    id: 'peacock', number: 2, name: 'Pavo Real', shortName: 'Pavo Real',
    scene: 'PeacockScene', description: 'Face the peacock and his flying feathers',
    accent: '#70e1b2', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'countryside', number: 3, name: 'Romería', shortName: 'Romería',
    scene: 'CountrysideScene', description: 'Sunshine, wildflowers & a picnic adventure',
    accent: '#ffd166', difficulty: 'Gentle',
  }),
  Object.freeze({
    id: 'school', number: 4, name: 'Examen de Mates', shortName: 'Examen de Mates',
    scene: 'SchoolScene', description: 'Face the teacher and his flying books',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'bullring', number: 5, name: 'Capea', shortName: 'Capea',
    scene: 'BullringScene', description: 'Jump the bulls to the sound of the band',
    accent: '#ffd166', difficulty: 'Easy',
  }),
  Object.freeze({
    id: 'home', number: 6, name: 'Mamá', shortName: 'Mamá',
    scene: 'HomeScene', description: 'Face Mum and her flying flip-flops',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'patio', number: 7, name: 'Patio', shortName: 'Patio',
    scene: 'PatioScene', description: 'Cross the patio and face Dad',
    accent: '#a8db79', difficulty: 'Adventure',
  }),
  Object.freeze({
    id: 'factory', number: 8, name: 'Nivel Secreto', shortName: 'Nivel Secreto',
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
