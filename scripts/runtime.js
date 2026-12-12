import { Miniflare } from 'miniflare';
import config from '../wrangler.json' with { type: 'json' };

// Local preview and network tests use workerd with the same Worker, binding
// and asset paths as deployment. No separate matchmaking implementation.
export function runtime(options = {}) {
  const { main, assets, compatibility_date, durable_objects } = config;
  return new Miniflare({
    modules: true,
    scriptPath: main,
    modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }],
    compatibilityDate: compatibility_date,
    durableObjects: Object.fromEntries(
      durable_objects.bindings.map((binding) => [
        binding.name,
        { className: binding.class_name, useSQLite: true },
      ]),
    ),
    assets: { directory: assets.directory, routerConfig: { has_user_worker: true } },
    ...options,
  });
}
