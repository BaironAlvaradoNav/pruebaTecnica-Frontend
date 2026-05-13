import { Component, EventEmitter, Input, Output } from '@angular/core';

import { Episode } from '../../../../core/models/episode.model';

@Component({
  selector: 'app-episode-list',
  templateUrl: './episode-list.component.html',
  styleUrl: './episode-list.component.scss',
})
export class EpisodeListComponent {
  @Input({ required: true }) episodes: Episode[] = [];
  @Output() episodeSelected = new EventEmitter<Episode>();

  selectEpisode(episode: Episode): void {
    this.episodeSelected.emit(episode);
  }
}
