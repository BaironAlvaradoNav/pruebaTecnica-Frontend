import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Episode } from '../models/episode.model';
import { RickAndMortyService } from './rick-and-morty.service';

describe('RickAndMortyService', () => {
  let service: RickAndMortyService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        RickAndMortyService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(RickAndMortyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch, merge and map episodes from all pages', () => {
    let response: Episode[] | undefined;

    service.getEpisodes().subscribe((episodes) => {
      response = episodes;
    });

    const pageOneRequest = httpMock.expectOne('https://rickandmortyapi.com/api/episode');
    pageOneRequest.flush({
      info: {
        count: 2,
        pages: 2,
        next: 'https://rickandmortyapi.com/api/episode?page=2',
        prev: null,
      },
      results: [
        {
          id: 1,
          name: 'Pilot',
          air_date: 'December 2, 2013',
          episode: 'S01E01',
          characters: ['https://rickandmortyapi.com/api/character/1'],
          url: 'https://rickandmortyapi.com/api/episode/1',
          created: '2017-11-10T12:56:33.798Z',
        },
      ],
    });

    const pageTwoRequest = httpMock.expectOne('https://rickandmortyapi.com/api/episode?page=2');
    pageTwoRequest.flush({
      info: {
        count: 2,
        pages: 2,
        next: null,
        prev: 'https://rickandmortyapi.com/api/episode',
      },
      results: [
        {
          id: 2,
          name: 'Lawnmower Dog',
          air_date: 'December 9, 2013',
          episode: 'S01E02',
          characters: ['https://rickandmortyapi.com/api/character/38'],
          url: 'https://rickandmortyapi.com/api/episode/2',
          created: '2017-11-10T12:56:33.916Z',
        },
      ],
    });

    expect(response?.length).toBe(2);
    expect(response?.[0].season).toBe(1);
    expect(response?.[1].numberInSeason).toBe(2);
    expect(response?.[1].characterUrls.length).toBe(1);
  });
});
