import type { Milestone } from '../types/milestone'

/** Every page below was opened and read on 30 December 2026. */
export const MILESTONES: readonly Milestone[] = [
  {
    id: 'deepest-scuba-dive',
    name: 'The deepest scuba dive',
    depthM: 332,
    text: 'Ahmed Gabr reached 332.35 metres in the Red Sea off Dahab, Egypt, on 18 September 2014. No one has dived deeper with a tank on their back.',
    sourceName: 'Guinness World Records',
    sourceUrl:
      'https://www.guinnessworldrecords.com/world-records/deepest-scuba-dive-male',
    height: 2.6,
  },
  {
    id: 'bathysphere',
    name: 'The bathysphere',
    depthM: 923,
    text: 'William Beebe and Otis Barton sat inside this steel ball off Bermuda on 15 August 1934. They went as deep as its steel cable allowed, and their record stood until 1949.',
    sourceName: 'Guinness World Records',
    sourceUrl:
      'https://www.guinnessworldrecords.com/world-records/103457-first-deep-ocean-dive',
    height: 2.6,
  },
  {
    id: 'whale-fall',
    name: 'Whale fall',
    depthM: 2_891,
    text: 'Researchers found a dead whale at this depth in Monterey Canyon, covered in worms. Rattails, hagfish and amphipods can strip a body to the bone in months, and the bones go on feeding other life.',
    sourceName: 'MBARI',
    sourceUrl:
      'https://www.mbari.org/news/whale-falls-islands-of-abundance-and-diversity-in-the-deep-sea/',
    height: 3,
  },
  {
    id: 'endurance',
    name: 'Endurance',
    depthM: 3_008,
    text: 'Ernest Shackleton’s ship sank under the ice of the Weddell Sea in 1915. She was found upright in 2022, with her wheel still standing at the stern.',
    sourceName: 'Endurance22',
    sourceUrl: 'https://endurance22.org/endurance-is-found',
    height: 4.4,
  },
  {
    id: 'titanic',
    name: 'Titanic',
    depthM: 3_800,
    text: 'The liner struck an iceberg and sank in the North Atlantic on 15 April 1912. In 2003 a research team filmed her bow from a small submarine built to dive to 6,000 metres.',
    sourceName: 'NOAA Ocean Exploration',
    sourceUrl: 'https://oceanexplorer.noaa.gov/?p=13754',
    height: 5,
  },
  {
    id: 'bismarck',
    name: 'Bismarck',
    depthM: 4_790,
    text: 'Robert Ballard found the German battleship in 1989, upright in the mud about 470 miles west of Brest.',
    sourceName: 'KBismarck',
    sourceUrl: 'https://kbismarck.com/wreck.html',
    height: 4.4,
  },
  {
    id: 'samuel-b-roberts',
    name: 'USS Samuel B. Roberts',
    depthM: 6_865,
    text: 'The deepest shipwreck ever found lies off Samar in the Philippines. It was found on 22 June 2022 and is a war grave, so its exact place is kept secret.',
    sourceName: 'Guinness World Records',
    sourceUrl: 'https://www.guinnessworldrecords.com/world-records/deepest-shipwreck',
    height: 4.6,
  },
  {
    id: 'trieste',
    name: 'Trieste',
    depthM: 10_911,
    text: 'On 23 January 1960, Jacques Piccard and Don Walsh sank for 4 hours and 47 minutes to the floor of the Challenger Deep. They stayed for 20 minutes, in a cloud of mud raised by their landing.',
    sourceName: 'US Naval History and Heritage Command',
    sourceUrl:
      'https://www.history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-041/h-041-6.html',
    height: 4.6,
  },
]
