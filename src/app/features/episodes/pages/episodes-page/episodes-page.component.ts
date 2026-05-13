import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { take } from 'rxjs';

import { Character } from '../../../../core/models/character.model';
import { Episode } from '../../../../core/models/episode.model';
import { RickAndMortyService } from '../../../../core/services/rick-and-morty.service';
import { EpisodeDetailModalComponent } from '../../components/episode-detail-modal/episode-detail-modal.component';
import { EpisodeFiltersComponent } from '../../components/episode-filters/episode-filters.component';
import { EpisodeListComponent } from '../../components/episode-list/episode-list.component';

type SortOrder = 'asc' | 'desc';
type SeasonFilter = 'all' | number;

const PAGE_SIZE = 9;

@Component({
  selector: 'app-episodes-page',
  imports: [
    EpisodeFiltersComponent,
    EpisodeListComponent,
    EpisodeDetailModalComponent,
  ],
  templateUrl: './episodes-page.component.html',
  styleUrl: './episodes-page.component.scss',
})
export class EpisodesPageComponent {
  protected isLoading = true;
  protected errorMessage: string | null = null;
  protected searchQuery = '';
  protected selectedSeason: SeasonFilter = 'all';
  protected sortOrder: SortOrder = 'asc';
  protected currentPage = 1;
  protected selectedEpisode: Episode | null = null;
  protected detailCharacters: Character[] = [];

  private episodes: Episode[] = [];
  private readonly characterCache = new Map<number, Character[]>();
  private readonly api = inject(RickAndMortyService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly pageSize = PAGE_SIZE;
  
  protected get seasonOptions(): number[] {
    const seasons = new Set(
      this.episodes.map((episode) => episode.season).filter((season) => season > 0),
    );

    return [...seasons].sort((seasonA, seasonB) => seasonA - seasonB);
  }

  protected get filteredEpisodes(): Episode[] {
    const normalizedQuery = this.searchQuery.trim().toLowerCase();
    let filteredEpisodes = [...this.episodes];

    if (normalizedQuery) {
      filteredEpisodes = filteredEpisodes.filter(
        (episode) =>
          episode.name.toLowerCase().includes(normalizedQuery) ||
          episode.code.toLowerCase().includes(normalizedQuery),
      );
    }

    if (this.selectedSeason !== 'all') {
      filteredEpisodes = filteredEpisodes.filter(
        (episode) => episode.season === this.selectedSeason,
      );
    }

    const sortDirection = this.sortOrder === 'asc' ? 1 : -1;

    return filteredEpisodes.sort(
      (episodeA, episodeB) => sortDirection * (episodeA.id - episodeB.id),
    );
  }

  protected get totalResults(): number {
    return this.filteredEpisodes.length;
  }

  protected get totalPages(): number {
    const total = Math.ceil(this.totalResults / this.pageSize);
    return total > 0 ? total : 1;
  }

  protected get paginatedEpisodes(): Episode[] {
    const safeCurrentPage = Math.min(this.currentPage, this.totalPages);
    const start = (safeCurrentPage - 1) * this.pageSize;
    return this.filteredEpisodes.slice(start, start + this.pageSize);
  }

  protected get fromResult(): number {
    if (!this.totalResults) {
      return 0;
    }

    const safeCurrentPage = Math.min(this.currentPage, this.totalPages);
    return (safeCurrentPage - 1) * this.pageSize + 1;
  }

  protected get toResult(): number {
    if (!this.fromResult) {
      return 0;
    }

    return this.fromResult + this.paginatedEpisodes.length - 1;
  }

  constructor() {
    this.loadEpisodes();
  }

  protected onQueryChanged(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.prefetchCharactersForVisibleEpisodes();
  }

  protected onSeasonChanged(season: SeasonFilter): void {
    this.selectedSeason = season;
    this.currentPage = 1;
    this.prefetchCharactersForVisibleEpisodes();
  }

  protected onSortChanged(sortOrder: SortOrder): void {
    this.sortOrder = sortOrder;
    this.currentPage = 1;
    this.prefetchCharactersForVisibleEpisodes();
  }

  protected previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage -= 1;
      this.prefetchCharactersForVisibleEpisodes();
    }
  }

  protected nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage += 1;
      this.prefetchCharactersForVisibleEpisodes();
    }
  }

  protected retryLoad(): void {
    this.characterCache.clear();
    this.loadEpisodes(true);
  }

  protected openEpisodeDetail(episode: Episode): void {
    const cachedCharacters = this.characterCache.get(episode.id);
    if (cachedCharacters) {
      this.selectedEpisode = episode;
      this.detailCharacters = cachedCharacters;
      return;
    }

    this.api
      .getCharactersForEpisode(episode)
      .pipe(take(1))
      .subscribe({
        next: (characters) => {
          this.characterCache.set(episode.id, characters);
          this.selectedEpisode = episode;
          this.detailCharacters = characters;
          this.cdr.markForCheck();
        },
        error: () => {
          this.characterCache.set(episode.id, []);
          this.selectedEpisode = episode;
          this.detailCharacters = [];
          this.cdr.markForCheck();
        },
      });
  }

  protected closeEpisodeDetail(): void {
    this.selectedEpisode = null;
    this.detailCharacters = [];
  }

  private loadEpisodes(forceRefresh = false): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.api
      .getEpisodes(forceRefresh)
      .pipe(take(1))
      .subscribe({
        next: (episodes) => {
          this.episodes = episodes;
          this.ensurePageRange();
          this.isLoading = false;
          this.prefetchCharactersForVisibleEpisodes();
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : 'No se pudieron obtener los episodios en este momento.';

          this.errorMessage = message;
          this.isLoading = false;
          this.cdr.markForCheck();
        },
      });
  }

  private ensurePageRange(): void {
    if (this.currentPage < 1) {
      this.currentPage = 1;
      return;
    }

    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }
  }

  private prefetchCharactersForVisibleEpisodes(): void {
    for (const episode of this.paginatedEpisodes) {
      if (this.characterCache.has(episode.id)) {
        continue;
      }

      this.api
        .getCharactersForEpisode(episode)
        .pipe(take(1))
        .subscribe({
          next: (characters) => {
            this.characterCache.set(episode.id, characters);
            if (this.selectedEpisode?.id === episode.id) {
              this.detailCharacters = characters;
              this.cdr.markForCheck();
            }
          },
          error: () => {
            this.characterCache.set(episode.id, []);
            if (this.selectedEpisode?.id === episode.id) {
              this.detailCharacters = [];
              this.cdr.markForCheck();
            }
          },
        });
    }
  }
}
