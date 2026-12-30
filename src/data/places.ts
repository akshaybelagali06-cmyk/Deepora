import type { Place } from '../types/place'

/** What surrounds each stop. Animals of the open water have no entry. */
export const PLACES: Readonly<Record<string, Place>> = {
  'flying-fish': { plumes: [{ kind: 'bubbles', at: [1.6, -1.4, -0.8], size: 1 }] },
  dugong: { plumes: [{ kind: 'bubbles', at: [1.2, 0.5, 0], size: 0.6 }] },

  // Coral reef
  'blue-ringed-octopus': {
    ground: { shape: 'rock-ledge', look: 'reef' },
    props: [
      { model: 'reef-coral', at: [-3.1, -0.1, -1.6], length: 2.6, turn: 0.4 },
      { model: 'tube-sponge', at: [1.3, -0.05, -3.4], length: 1.7, turn: 2 },
      { model: 'reef-coral', at: [2.8, -0.05, -1.9], length: 2.2, turn: 2.6 },
    ],
  },
  // Kelp forest
  'green-turtle': {
    props: [{ model: 'kelp', at: [0.6, -1.8, -4.6], length: 13 }],
  },
  // A tuna hunts through the school.
  'oil-sardine': {
    props: [{ model: 'yellowfin-tuna', at: [0.5, 0.3, 0.2], length: 2, hunter: true }],
  },
  'lions-mane-jelly': {
    props: [{ model: 'kelp', at: [-0.7, -1.2, -5.2], length: 13, turn: 3.1 }],
  },
  'devil-firefish': {
    ground: { shape: 'rock-ledge', look: 'reef', drop: 0.15 },
    props: [
      { model: 'tube-sponge', at: [-2.6, -0.05, -1.7], length: 1.5, turn: 4 },
      { model: 'reef-coral', at: [2.9, -0.1, -1.8], length: 1.9, turn: 5 },
    ],
  },
  'blue-whale': {
    props: [{ model: 'krill', at: [-2.2, 2.4, 0.6], length: 0.16 }],
  },
  'pharaoh-cuttlefish': {
    ground: { shape: 'mud-plain', look: 'sand', drop: 0.25 },
  },

  // Continental slope
  'chambered-nautilus': { ground: { shape: 'cliff', look: 'slope' } },
  coelacanth: {
    ground: { shape: 'rock-ledge', look: 'slope', flip: true, drop: 0.3 },
  },
  'spider-crab': { ground: { shape: 'mud-plain', look: 'mud' } },
  'deepest-scuba-dive': {
    ground: { shape: 'cliff', look: 'slope', flip: true },
    props: [{ model: 'diver', at: [1.5, 1.3, 0], length: 2.4, turn: -0.7, tilt: 0.25 }],
    plumes: [{ kind: 'bubbles', at: [1.62, 2.3, 0.25], size: 0.8 }],
  },
  'giant-isopod': { ground: { shape: 'mud-plain', look: 'mud', flip: true } },
  bathysphere: {
    props: [
      {
        model: 'bathysphere',
        at: [1.5, 1.3, 0],
        length: 2.3,
        turn: -0.35,
        look: 'paint',
      },
    ],
  },

  // Hot vents
  'yeti-crab': {
    ground: { shape: 'rock-ledge', look: 'basalt', flip: true },
    props: [
      { model: 'chimney', at: [2.7, -0.1, -2.3], length: 2.7, look: 'mineral' },
      {
        model: 'chimney',
        at: [-3.4, -0.1, -3.6],
        length: 3.6,
        turn: 2,
        look: 'mineral',
      },
    ],
    plumes: [
      { kind: 'smoke', at: [2.75, 2.55, -2.3], size: 1 },
      { kind: 'smoke', at: [-3.4, 3.4, -3.6], size: 1.3 },
    ],
  },
  'kairei-shrimp': {
    ground: { shape: 'rock-ledge', look: 'basalt', drop: 0.2 },
    props: [
      { model: 'chimney', at: [-1.9, -0.1, -1.9], length: 3, turn: 4, look: 'mineral' },
      {
        model: 'chimney',
        at: [3.3, -0.1, -3.4],
        length: 2.4,
        turn: 1,
        look: 'mineral',
      },
    ],
    plumes: [{ kind: 'smoke', at: [-1.9, 2.85, -1.9], size: 1.1 }],
  },
  'pompeii-worm': {
    ground: { shape: 'rock-ledge', look: 'basalt', flip: true },
    props: [
      { model: 'chimney', at: [-2.5, -0.1, -2], length: 2.8, turn: 5, look: 'mineral' },
    ],
    plumes: [{ kind: 'smoke', at: [-2.5, 2.7, -2], size: 1 }],
  },
  'giant-tubeworm': {
    ground: { shape: 'rock-ledge', look: 'basalt' },
    props: [
      { model: 'giant-tubeworm', at: [-3.4, 0.9, -2.6], length: 1.9, turn: 2.2 },
      { model: 'giant-tubeworm', at: [3.6, 0.9, -2.9], length: 2, turn: 4.1 },
      {
        model: 'chimney',
        at: [1.8, -0.1, -4.4],
        length: 3.7,
        turn: 3,
        look: 'mineral',
      },
    ],
    plumes: [{ kind: 'smoke', at: [1.8, 3.5, -4.4], size: 1.3 }],
  },
  'scaly-foot-snail': {
    ground: { shape: 'rock-ledge', look: 'basalt', flip: true },
    props: [
      { model: 'chimney', at: [3, -0.1, -2.6], length: 3, turn: 0.6, look: 'mineral' },
      { model: 'scaly-foot-snail', at: [-1.7, 0.12, -0.9], length: 0.5, turn: 2.4 },
      { model: 'scaly-foot-snail', at: [-1.2, 0.12, -1.4], length: 0.42, turn: 4 },
    ],
    plumes: [{ kind: 'smoke', at: [3, 2.85, -2.6], size: 1.1 }],
  },

  // Soft bottom of the deep basins
  'whale-fall': {
    ground: { shape: 'mud-plain', look: 'plain' },
    props: [
      { model: 'whale-fall', at: [1.1, 0.12, -0.6], length: 6, turn: 0.3 },
      { model: 'abyssal-grenadier', at: [2.4, 1.1, 0], length: 1.6 },
      { model: 'yaquina-grenadier', at: [0, 0.8, -1.5], length: 1.4 },
      { model: 'scavenger-amphipod', at: [1.6, 0.6, -0.2], length: 0.2 },
      { model: 'sea-pig', at: [-1.9, 0.12, 0.5], length: 0.5, turn: 2.6 },
    ],
  },
  endurance: {
    ground: { shape: 'mud-plain', look: 'plain', flip: true },
    props: [
      {
        model: 'sailing-ship',
        at: [4.1, -0.12, -3.4],
        length: 9.5,
        turn: 0.64,
        look: 'wood',
      },
    ],
  },
  'pearl-octopus': {
    ground: { shape: 'rock-ledge', look: 'basalt' },
    props: [
      { model: 'pearl-octopus', at: [-1.9, 0.3, -0.7], length: 0.9, turn: 2 },
      { model: 'pearl-octopus', at: [2.2, 0.3, -1.2], length: 1, turn: 4.4 },
      { model: 'pearl-octopus', at: [0.7, 0.3, -2.1], length: 0.85, turn: 1 },
      { model: 'seamount-sponge', at: [-3.6, 0.3, -2.7], length: 2.2, turn: 1 },
    ],
  },
  'harp-sponge': { ground: { shape: 'mud-plain', look: 'plain', flip: true } },
  'giant-sea-spider': { ground: { shape: 'mud-plain', look: 'plain' } },
  titanic: {
    ground: { shape: 'mud-plain', look: 'plain', flip: true },
    props: [
      {
        model: 'liner-bow',
        at: [6.7, -0.15, -11],
        length: 24,
        turn: 4.14,
        look: 'rust',
      },
    ],
  },
  'predatory-tunicate': {
    ground: { shape: 'rock-ledge', look: 'slope' },
    props: [
      { model: 'deep-corals', at: [-3, 0.7, -2.4], length: 2.8, turn: 0.4 },
      { model: 'seamount-sponge', at: [3.1, 0.3, -2.2], length: 1.8, turn: 2 },
    ],
  },
  'casper-octopus': { ground: { shape: 'mud-plain', look: 'plain', flip: true } },
  'tripod-fish': { ground: { shape: 'mud-plain', look: 'plain' } },
  'bamboo-coral': {
    ground: { shape: 'rock-ledge', look: 'slope', flip: true },
    props: [{ model: 'deep-corals', at: [3.4, 0.6, -2.6], length: 2.4, turn: 3 }],
  },
  'deepsea-lizardfish': { ground: { shape: 'mud-plain', look: 'plain' } },
  bismarck: {
    ground: { shape: 'mud-plain', look: 'plain', flip: true },
    props: [
      {
        model: 'battleship',
        at: [7.4, -0.2, -7],
        length: 19,
        turn: 3.78,
        look: 'steel',
      },
    ],
  },
  'gummy-squirrel': { ground: { shape: 'mud-plain', look: 'plain' } },
  'sea-pig': {
    ground: { shape: 'mud-plain', look: 'plain', flip: true },
    props: [
      { model: 'sea-pig', at: [-2.3, 0.3, -1.3], length: 0.95, turn: 0.5 },
      { model: 'sea-pig', at: [2.5, 0.3, -2.4], length: 1, turn: 2.9 },
      { model: 'sea-pig', at: [0.8, 0.3, -4], length: 0.95, turn: 1.4 },
    ],
  },
  'seep-clam': {
    ground: { shape: 'mud-plain', look: 'mud' },
    props: [
      { model: 'seep-clam', at: [-1.6, 0.15, -0.9], length: 0.8, turn: 1.6 },
      { model: 'seep-clam', at: [1.6, 0.15, -1.5], length: 0.9, turn: 3.6 },
    ],
  },

  // Trenches
  'samuel-b-roberts': {
    ground: { shape: 'rock-ledge', look: 'trench', flip: true },
    props: [
      {
        model: 'destroyer-bow',
        at: [4, -0.15, -4.4],
        length: 10.5,
        turn: 3.9,
        tilt: 0.12,
        look: 'steel',
      },
    ],
  },
  'supergiant-amphipod': { ground: { shape: 'cliff', look: 'trench' } },
  'hadal-sea-urchin': { ground: { shape: 'rock-ledge', look: 'trench', flip: true } },
  'mariana-snailfish': { ground: { shape: 'cliff', look: 'trench', flip: true } },
  dulcibella: { ground: { shape: 'cliff', look: 'trench' } },
  'crowned-sea-cucumber': { ground: { shape: 'rock-ledge', look: 'trench' } },
  'sea-lily': {
    ground: { shape: 'rock-ledge', look: 'trench', flip: true },
    props: [
      { model: 'sea-lily', at: [-2.6, 0.9, -1.8], length: 1.7, turn: 2 },
      { model: 'sea-lily', at: [2.8, 0.9, -2.6], length: 1.8, turn: 4 },
    ],
  },
  'hadal-anemone': { ground: { shape: 'rock-ledge', look: 'trench' } },
  'hadal-tubeworm': { ground: { shape: 'mud-plain', look: 'trench' } },
  'hunting-sponge': { ground: { shape: 'mud-plain', look: 'trench', flip: true } },
  xenophyophore: { ground: { shape: 'mud-plain', look: 'plain' } },
  'deepest-sea-cucumber': { ground: { shape: 'mud-plain', look: 'plain', flip: true } },
  trieste: {
    ground: { shape: 'mud-plain', look: 'plain' },
    props: [
      { model: 'trieste', at: [2, 0.1, -1.6], length: 6.4, turn: 0.5, look: 'paint' },
    ],
  },
}
