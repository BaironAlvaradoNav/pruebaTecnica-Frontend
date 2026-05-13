import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';

import { Character } from '../../../../core/models/character.model';
import { Episode } from '../../../../core/models/episode.model';

@Component({
  selector: 'app-episode-detail-modal',
  templateUrl: './episode-detail-modal.component.html',
  styleUrl: './episode-detail-modal.component.scss',
})
export class EpisodeDetailModalComponent {
  @Input() isOpen = false;
  @Input() episode: Episode | null = null;
  @Input() characters: Character[] = [];

  @Output() close = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen) {
      this.close.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }
}
