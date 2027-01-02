import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  accountId: '645e11e01220d81ef4e2dba33eee8a01',
  worker: {
    name: 'comflu',
    entrypoint: './worker/index.ts',
    compatibilityDate: '2026-12-18',
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      COMFLU_REELS_KV: bindings.kv({
        id: '667793f71b604631b4ba97dcaf4e9c6b',
      }),
    },
    domains: ['comflu.app', 'www.comflu.app'],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
