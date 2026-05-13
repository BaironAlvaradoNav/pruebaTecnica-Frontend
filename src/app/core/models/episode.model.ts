export interface EpisodeApiModel {
  id: number;
  name: string;
  air_date: string;
  episode: string;
  characters: string[];
  url: string;
  created: string;
}

export interface Episode {
  id: number;
  name: string;
  airDate: string;
  code: string;
  season: number;
  numberInSeason: number;
  characterUrls: string[];
}
