import { describe, it, expect, vi, afterEach } from 'vitest';
import { AUTH_PLACES, getRandomAuthPlace } from '@/data/placesData';

describe('placesData (selección aleatoria de paisajes argentinos para login y registro)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('incluye las 6 fotografías de regiones argentinas con src, alt y label válidos', () => {
    expect(AUTH_PLACES).toHaveLength(6);
    for (const place of AUTH_PLACES) {
      expect(place.id).toBeTruthy();
      expect(place.src).toBeTruthy();
      expect(place.alt).toBeTruthy();
      expect(place.label).toBeTruthy();
    }
  });

  it('getRandomAuthPlace selecciona distintos lugares según Math.random', () => {
    vi.spyOn(Math, 'random').mockReturnValueOnce(0);
    expect(getRandomAuthPlace().id).toBe(AUTH_PLACES[0].id);

    vi.spyOn(Math, 'random').mockReturnValueOnce(0.99);
    expect(getRandomAuthPlace().id).toBe(AUTH_PLACES[AUTH_PLACES.length - 1].id);
  });
});
