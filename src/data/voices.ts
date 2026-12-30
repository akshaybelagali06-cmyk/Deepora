/** Real recordings, by animal id. All were made by the US government agency NOAA. */
export const VOICES: Readonly<
  Record<string, { file: string; note: string; sourceUrl: string }>
> = {
  'blue-whale': {
    file: '/sounds/blue-whale.wav',
    note: 'Played ten times faster. The real call is almost too low for us to hear.',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Blue_Whale_NE_Pacific.ogg',
  },
  'sperm-whale': {
    file: '/sounds/sperm-whale.mp3',
    note: 'Clicks that find prey in the dark.',
    sourceUrl:
      'https://www.fisheries.noaa.gov/national/science-data/sounds-ocean-mammals',
  },
  'cuviers-beaked-whale': {
    file: '/sounds/cuviers-beaked-whale.mp3',
    note: 'Clicks played at a third of their speed, because the real ones are too high to hear.',
    sourceUrl:
      'https://www.fisheries.noaa.gov/national/science-data/sounds-ocean-mammals',
  },
}

/** Heard far away, now and then, in the upper ocean. */
export const DISTANT_SONG = '/sounds/humpback-song.mp3'
