import { MeshBuilder } from './kit'
import { vampireSquid } from './build/cephalopods'
import * as fish from './build/fish'
import * as crustaceans from './build/crustaceans'
import * as jellies from './build/jellies'
import * as places from './build/places'
import * as seabed from './build/seabed'
import * as squids from './build/squids'
import * as vessels from './build/vessels'
import * as worms from './build/worms'

/** `pose` runs from 0 (relaxed) to 1 (the special pose). */
export type Shape = (b: MeshBuilder, pose: number) => void

/** Shapes made in code, by model id. Only the geometry worker loads this file. */
export const SHAPES: Readonly<Record<string, Shape>> = {
  'vampire-squid': vampireSquid,
  'flying-fish': fish.flyingFish,
  'ocean-sunfish': fish.oceanSunfish,
  coelacanth: fish.coelacanth,
  oarfish: fish.oarfish,
  hatchetfish: fish.hatchetfish,
  lanternfish: fish.lanternfish,
  'megamouth-shark': fish.megamouth,
  'greenland-shark': fish.greenlandShark,
  'frilled-shark': fish.frilledShark,
  viperfish: fish.viperfish,
  'black-swallower': fish.blackSwallower,
  whalefish: fish.whalefish,
  'giant-cusk-eel': fish.cuskEel,
  'tripod-fish': fish.tripodFish,
  'mariana-snailfish': (b) => fish.snailfish(b),
  'deepest-snailfish': (b) => fish.snailfish(b, 0.88),
  barreleye: fish.barreleye,
  'sperm-whale': fish.spermWhale,
  'cuviers-beaked-whale': fish.beakedWhale,
  'leatherback-turtle': fish.leatherback,
  'firefly-squid': squids.fireflySquid,
  'giant-squid': squids.giantSquid,
  'colossal-squid': squids.colossalSquid,
  'glass-squid': squids.glassSquid,
  'rams-horn-squid': squids.ramsHornSquid,
  'octopus-squid': squids.octopusSquid,
  taningia: squids.taningia,
  'blue-ringed-octopus': squids.blueRingedOctopus,
  'pearl-octopus': squids.pearlOctopus,
  'casper-octopus': squids.casperOctopus,
  'dumbo-octopus': squids.dumboOctopus,
  'moon-jelly': jellies.moonJelly,
  'lions-mane-jelly': jellies.lionsMane,
  'silky-jelly': jellies.silkyJelly,
  'giant-phantom-jelly': jellies.phantomJelly,
  'crown-jelly': jellies.crownJelly,
  'big-red-jelly': jellies.bigRedJelly,
  'psychedelic-jelly': jellies.psychedelicJelly,
  'bloody-belly-comb-jelly': jellies.combJelly,
  'sea-angel': jellies.seaAngel,
  pyrosome: jellies.pyrosome,
  'giant-larvacean': jellies.larvacean,
  'red-siphonophore': jellies.redSiphonophore,
  'angler-siphonophore': jellies.anglerSiphonophore,
  'mystery-mollusc': jellies.mysteryMollusc,
  'pigbutt-worm': worms.pigbuttWorm,
  'pompeii-worm': worms.pompeiiWorm,
  'giant-tubeworm': worms.giantTubeworm,
  'hadal-tubeworm': worms.hadalTubeworm,
  'bomber-worm': worms.bomberWorm,
  'gossamer-worm': worms.gossamerWorm,
  'headless-chicken': worms.headlessChicken,
  'gummy-squirrel': worms.gummySquirrel,
  'sea-pig': worms.seaPig,
  'crowned-sea-cucumber': worms.crownedCucumber,
  'deepest-sea-cucumber': worms.deepestCucumber,
  'spider-crab': crustaceans.spiderCrab,
  'yeti-crab': crustaceans.yetiCrab,
  'kairei-shrimp': crustaceans.kaireiShrimp,
  'crystal-amphipod': crustaceans.crystalAmphipod,
  'scavenger-amphipod': crustaceans.scavengerAmphipod,
  'supergiant-amphipod': crustaceans.supergiantAmphipod,
  dulcibella: crustaceans.dulcibella,
  'challenger-amphipod': crustaceans.challengerAmphipod,
  'giant-sea-spider': crustaceans.seaSpider,
  'scaly-foot-snail': seabed.scalyFoot,
  'harp-sponge': seabed.harpSponge,
  'hunting-sponge': seabed.huntingSponge,
  'bamboo-coral': seabed.bambooCoral,
  'predatory-tunicate': seabed.predatoryTunicate,
  'stalked-ascidian': seabed.stalkedAscidian,
  'seep-clam': seabed.seepClam,
  'hadal-sea-urchin': seabed.hadalUrchin,
  'sea-lily': seabed.seaLily,
  'hadal-anemone': seabed.hadalAnemone,
  xenophyophore: seabed.xenophyophore,
  'rock-ledge': places.rockLedge,
  'mud-plain': places.mudPlain,
  cliff: places.cliff,
  chimney: places.chimney,
  kelp: places.kelp,
  'liner-bow': vessels.linerBow,
  'sailing-ship': vessels.sailingShip,
  battleship: vessels.battleship,
  'destroyer-bow': vessels.destroyerBow,
  bathysphere: vessels.bathysphere,
  trieste: vessels.trieste,
}

/** Shapes with a second pose to blend to. */
export const POSED: ReadonlySet<string> = new Set(['vampire-squid'])

export function buildShape(id: string, detail: number) {
  const shape = SHAPES[id]
  if (!shape) throw new Error(`There is no shape called ${id}.`)
  const builder = new MeshBuilder(detail)
  shape(builder, 0)
  if (!POSED.has(id)) return builder.finish()
  const posed = new MeshBuilder(detail)
  shape(posed, 1)
  return builder.finish(posed)
}
