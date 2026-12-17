/**
 * Central catalogue. New levels only need a definition and one entry here.
 * `id` is permanent save data; `scene` is the Phaser scene key.
 */
export const LEVELS = Object.freeze([
  Object.freeze({
    id: 'patio', number: 1, name: 'Patio', shortName: 'Patio',
    scene: 'PatioScene', description: 'Cross the patio and face Dad',
    introduction: '¡Si quiero salir a la plaza tengo que superar a Coco, a mamá y a papá!',
    accent: '#a8db79', difficulty: 'Adventure',
  }),
  Object.freeze({
    id: 'square', number: 2, name: 'La Plaza', shortName: 'La Plaza',
    scene: 'SquareScene', description: 'Dodge the storks until the exit appears',
    introduction: '¡Estas cigüeñas se han vuelto locas! ¡Para avanzar tengo que evitar sus lanzamientos!',
    accent: '#ffd166', difficulty: 'Survival',
  }),
  Object.freeze({
    id: 'peacock', number: 3, name: 'Pavo Real', shortName: 'Pavo Real',
    scene: 'PeacockScene', description: 'Face the peacock and his flying feathers',
    introduction: '¡Un pavo real se ha escapado, debo detenerle!',
    accent: '#70e1b2', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'countryside', number: 4, name: 'Romería', shortName: 'Romería',
    scene: 'CountrysideScene', description: 'Sunshine, wildflowers & a picnic adventure',
    introduction: 'Nos vamos de romería, pero el camino no será fácil.',
    accent: '#ffd166', difficulty: 'Gentle',
  }),
  Object.freeze({
    id: 'school', number: 5, name: 'Examen de Mates', shortName: 'Examen de Mates',
    scene: 'SchoolScene', description: 'Face the teacher and his flying books',
    introduction: '¡Uy! ¡Hoy hay examen, espero haber estudiado todo!',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'bullring', number: 6, name: 'Capea', shortName: 'Capea',
    scene: 'BullringScene', description: 'Jump the bulls to the sound of the band',
    introduction: 'Nos vamos de capea por San Blas, ¡ojo no te pille el toro!',
    accent: '#ffd166', difficulty: 'Easy',
  }),
  Object.freeze({
    id: 'home', number: 7, name: 'Mamá', shortName: 'Mamá',
    scene: 'HomeScene', description: 'Face Mum and her flying flip-flops',
    introduction: 'Se me olvidó hacer los deberes. Ojo con mamá y su chancla.',
    accent: '#ffb88c', difficulty: 'Boss',
  }),
  Object.freeze({
    id: 'factory', number: 8, name: 'Nivel Secreto', shortName: 'Nivel Secreto',
    scene: 'FactoryScene', description: 'Whirring machines & one very grumpy robot',
    introduction: '¿Y esto?',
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
