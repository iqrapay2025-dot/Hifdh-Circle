import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getClerkMiddlewareProxyUrl,
  getClerkProxyUrl,
} from './clerkProxyMiddleware.ts';

const request = {
  headers: {
    'x-forwarded-host': 'hifdh-circle.vercel.app, hifdh-circle.replit.app',
    'x-forwarded-proto': 'https',
    host: 'internal-api',
  },
};

test('Clerk proxy URL defaults to the existing Replit API path', () => {
  const replitRequest = {
    headers: {
      'x-forwarded-proto': 'https',
      host: 'hifdh-circle.replit.app',
    },
  };
  assert.equal(
    getClerkProxyUrl(replitRequest, undefined),
    'https://hifdh-circle.replit.app/api/__clerk',
  );
  assert.equal(
    getClerkProxyUrl(request, undefined),
    'https://hifdh-circle.vercel.app/api/__clerk',
  );
  assert.equal(getClerkMiddlewareProxyUrl(request, undefined), undefined);
});

test('Clerk proxy URL uses the configured public path and forwarded host', () => {
  assert.equal(
    getClerkProxyUrl(request, '/__clerk'),
    'https://hifdh-circle.vercel.app/__clerk',
  );
  assert.equal(
    getClerkMiddlewareProxyUrl(request, '/__clerk'),
    'https://hifdh-circle.vercel.app/__clerk',
  );
});
