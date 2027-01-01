import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { resolveConfig } from '../config';
import {
  APPLY_STRATEGY,
  ARENA_CATEGORIES,
  ARENA_SOURCE,
  FETCH_TIMEOUT_MS,
  FUZZY_THRESHOLD,
  RANKING_WEIGHTS,
  REASONING_MODEL_PATTERNS,
  RECOMMENDATION_COUNT_DEFAULT,
  RECOMMENDATION_COUNT_MAX,
  RECOMMENDATION_COUNT_MIN,
} from '../constants';

describe('resolveConfig', () => {
  it('uses extension constants when raw is empty', () => {
    const c = resolveConfig({});
    expect(c.arena.source).toBe(ARENA_SOURCE);
    expect(c.arena.categories).toEqual(ARENA_CATEGORIES);
    expect(c.ranking.weights).toEqual(RANKING_WEIGHTS);
    expect(c.modelAliases).toEqual({});
    expect(c.matching.fuzzyThreshold).toBe(FUZZY_THRESHOLD);
    expect(c.applyStrategy).toBe(APPLY_STRATEGY);
    expect(c.fetch.timeoutMs).toBe(FETCH_TIMEOUT_MS);
    expect(c.reasoningModelPatterns).toEqual(REASONING_MODEL_PATTERNS);
    expect(c.artificialAnalysis.apiKey).toBe('');
    expect(c.cursor.apiKey).toBe('');
    expect(c.recommendationCount).toBe(RECOMMENDATION_COUNT_DEFAULT);
  });

  it('ignores overrides of internal constants', () => {
    const c = resolveConfig({
      ranking: { weights: { taskFit: 0.7, arena: 0.2, cost: 0.1 } },
      fetch: { timeoutMs: 1 },
      matching: { fuzzyThreshold: 0.1 },
      applyStrategy: 'clipboard-only',
    });
    expect(c.ranking.weights).toEqual(RANKING_WEIGHTS);
    expect(c.fetch.timeoutMs).toBe(FETCH_TIMEOUT_MS);
    expect(c.matching.fuzzyThreshold).toBe(FUZZY_THRESHOLD);
    expect(c.applyStrategy).toBe(APPLY_STRATEGY);
  });

  it('overrides api keys', () => {
    const c = resolveConfig({
      artificialAnalysis: { apiKey: 'aa' },
      cursor: { apiKey: 'cursor' },
    });
    expect(c.artificialAnalysis.apiKey).toBe('aa');
    expect(c.cursor.apiKey).toBe('cursor');
  });

  it('defaults language to en and accepts only fr', () => {
    expect(resolveConfig({}).language).toBe('en');
    expect(resolveConfig({ language: 'fr' }).language).toBe('fr');
    expect(resolveConfig({ language: 'de' }).language).toBe('en');
    expect(resolveConfig({ language: '' }).language).toBe('en');
  });

  it('accepts an integer recommendation count from 3 to 5 and otherwise uses 3', () => {
    expect(resolveConfig({ recommendationCount: 3 }).recommendationCount).toBe(3);
    expect(resolveConfig({ recommendationCount: 4 }).recommendationCount).toBe(4);
    expect(resolveConfig({ recommendationCount: 5 }).recommendationCount).toBe(5);
    expect(resolveConfig({ recommendationCount: 2 }).recommendationCount).toBe(3);
    expect(resolveConfig({ recommendationCount: 6 }).recommendationCount).toBe(3);
    expect(resolveConfig({ recommendationCount: 10 }).recommendationCount).toBe(3);
    expect(resolveConfig({ recommendationCount: 3.5 }).recommendationCount).toBe(3);
    expect(resolveConfig({ recommendationCount: '4' }).recommendationCount).toBe(3);
  });

  it('matches the contributed recommendationCount bounds', () => {
    const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
      contributes: {
        configuration: {
          properties: Record<string, { minimum?: number; maximum?: number; default?: number }>;
        };
      };
    };
    const property =
      pkg.contributes.configuration.properties['taskModelAdvisor.recommendationCount'];
    expect(property).toMatchObject({
      type: 'number',
      minimum: RECOMMENDATION_COUNT_MIN,
      maximum: RECOMMENDATION_COUNT_MAX,
      default: RECOMMENDATION_COUNT_DEFAULT,
      description: 'Number of model recommendations to show (3–5).',
    });
  });
});
