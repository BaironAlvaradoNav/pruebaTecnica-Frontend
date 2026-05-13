import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-episode-filters',
  templateUrl: './episode-filters.component.html',
  styleUrl: './episode-filters.component.scss',
})
export class EpisodeFiltersComponent {
  @Input() query = '';
  @Input() selectedSeason: 'all' | number = 'all';
  @Input() seasonOptions: number[] = [];
  @Input() sortOrder: 'asc' | 'desc' = 'asc';

  @Output() queryChange = new EventEmitter<string>();
  @Output() seasonChange = new EventEmitter<'all' | number>();
  @Output() sortChange = new EventEmitter<'asc' | 'desc'>();

  onQueryInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.queryChange.emit(value);
  }

  onSeasonSelected(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;

    if (value === 'all') {
      this.seasonChange.emit('all');
      return;
    }

    this.seasonChange.emit(Number(value));
  }

  onSortSelected(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as 'asc' | 'desc';
    this.sortChange.emit(value);
  }
}
