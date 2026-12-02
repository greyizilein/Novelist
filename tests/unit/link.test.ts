import { describe, expect, it } from 'vitest';
import {
  BadLinkError,
  buildConnectLink,
  normalizeBaseUrl,
  readConnectParam,
} from '../../src/lib/link';

describe('normalizeBaseUrl', () => {
  it.each([
    ['https://boc-watch.trycloudflare.com', 'https://boc-watch.trycloudflare.com'],
    ['https://boc-watch.trycloudflare.com/', 'https://boc-watch.trycloudflare.com'],
    ['https://boc-watch.trycloudflare.com/api', 'https://boc-watch.trycloudflare.com'],
    ['  https://boc-watch.trycloudflare.com/v1/  ', 'https://boc-watch.trycloudflare.com'],
    ['boc-watch.trycloudflare.com', 'https://boc-watch.trycloudflare.com'],
    ['http://localhost:5001', 'http://localhost:5001'],
    ['http://127.0.0.1:5099/api', 'http://127.0.0.1:5099'],
  ])('cleans %s', (input, expected) => {
    expect(normalizeBaseUrl(input)).toBe(expected);
  });

  it.each([
    '',
    '   ',
    'not a link',
    'ftp://x.trycloudflare.com',
    'http://example.com',
    'javascript:alert(1)',
    'https://nodots',
  ])('rejects %j', (input) => {
    expect(() => normalizeBaseUrl(input)).toThrow(BadLinkError);
  });
});

describe('connect links', () => {
  it('round trips through the address bar', () => {
    const link = buildConnectLink(
      'https://offline-writer.example/',
      'https://a-b.trycloudflare.com/api',
    );
    expect(link).toBe('https://offline-writer.example/?s=https%3A%2F%2Fa-b.trycloudflare.com');
    expect(readConnectParam(new URL(link).search)).toBe('https://a-b.trycloudflare.com');
  });
  it('ignores a missing or unsafe parameter', () => {
    expect(readConnectParam('')).toBeNull();
    expect(readConnectParam('?s=javascript:alert(1)')).toBeNull();
  });
});
