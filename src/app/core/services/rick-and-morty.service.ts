import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  catchError,
  map,
  Observable,
  of,
  switchMap,
  throwError,
} from 'rxjs';

import { ApiListResponse } from '../models/api-response.model';
import { Character, CharacterApiModel } from '../models/character.model';
import { Episode, EpisodeApiModel } from '../models/episode.model';

const API_BASE_URL = 'https://rickandmortyapi.com/api';
const EPISODE_CODE_PATTERN = /^S(\d+)E(\d+)$/i;

@Injectable({
  providedIn: 'root',
})
export class RickAndMortyService {
  private readonly http = inject(HttpClient);
  private episodesCache: Episode[] | null = null;

  getEpisodes(forceRefresh = false): Observable<Episode[]> {
    if (!forceRefresh && this.episodesCache) {
      return of(this.episodesCache);
    }

    return this.fetchAllEpisodes().pipe(
      map((episodes) => {
        this.episodesCache = episodes;
        return episodes;
      }),
      catchError((error: unknown) => throwError(() => this.toError(error))),
    );
  }

  getCharactersForEpisode(
    episode: Episode,
    maxCharacters = 8,
  ): Observable<Character[]> {
    const ids = episode.characterUrls
      .slice(0, maxCharacters)
      .map((characterUrl) => this.extractCharacterId(characterUrl))
      .filter((id): id is number => id !== null);

    if (!ids.length) {
      return of([]);
    }

    return this.http
      .get<CharacterApiModel | CharacterApiModel[]>(
        `${API_BASE_URL}/character/${ids.join(',')}`,
      )
      .pipe(
        map((response) => (Array.isArray(response) ? response : [response])),
        map((characters) => characters.map((character) => this.mapCharacter(character))),
        catchError(() => of([])),
      );
  }

  private fetchAllEpisodes(): Observable<Episode[]> {
    return this.fetchEpisodePage(`${API_BASE_URL}/episode`);
  }

  private fetchEpisodePage(
    pageUrl: string,
    collectedEpisodes: EpisodeApiModel[] = [],
  ): Observable<Episode[]> {
    return this.http.get<ApiListResponse<EpisodeApiModel>>(pageUrl).pipe(
      switchMap((response) => {
        const mergedEpisodes = [...collectedEpisodes, ...response.results];

        if (!response.info.next) {
          return of(mergedEpisodes.map((episode) => this.mapEpisode(episode)));
        }

        return this.fetchEpisodePage(response.info.next, mergedEpisodes);
      }),
    );
  }

  private mapEpisode(episode: EpisodeApiModel): Episode {
    const match = EPISODE_CODE_PATTERN.exec(episode.episode);
    const season = match ? Number(match[1]) : 0;
    const numberInSeason = match ? Number(match[2]) : 0;

    return {
      id: episode.id,
      name: episode.name,
      airDate: episode.air_date,
      code: episode.episode,
      season,
      numberInSeason,
      characterUrls: episode.characters,
    };
  }

  private mapCharacter(character: CharacterApiModel): Character {
    return {
      id: character.id,
      name: character.name,
      status: character.status,
      species: character.species,
      image: character.image,
    };
  }

  private extractCharacterId(characterUrl: string): number | null {
    const parsedId = Number(characterUrl.split('/').at(-1));
    return Number.isInteger(parsedId) ? parsedId : null;
  }

  private toError(error: unknown): Error {
    if (error instanceof Error) {
      return error;
    }

    return new Error('No se pudieron cargar los episodios de la API de Rick and Morty.');
  }
}
