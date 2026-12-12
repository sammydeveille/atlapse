// The OpenAPI document, generated from the contract's route table and zod
// schemas, so it cannot drift from what the server validates.
import { API_PREFIX, routes, type RouteDef } from '@atlapse/contract';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { ZodTypeAny } from 'zod';

const schema = (z: ZodTypeAny) => {
  const { $schema: _, ...rest } = zodToJsonSchema(z as never, { target: 'openApi3', $refStrategy: 'none' }) as Record<string, unknown>;
  return rest;
};

function parameters(d: RouteDef) {
  const out: unknown[] = [];
  for (const [name] of Object.entries(d.params?.shape ?? {})) out.push({ name, in: 'path', required: true, schema: { type: 'string' } });
  for (const [name, z] of Object.entries(d.query?.shape ?? {})) {
    const zz = z as ZodTypeAny;
    out.push({ name, in: 'query', required: !zz.isOptional(), description: zz.description, schema: { type: name === 'from' || name === 'to' || name === 'lon' || name === 'lat' || name === 'km' ? 'number' : 'string' } });
  }
  return out;
}

export function openApiDocument() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const d of Object.values(routes) as RouteDef[]) {
    const p = API_PREFIX + d.path.replace(/:(\w+)/g, '{$1}');
    paths[p] = {
      ...(paths[p] ?? {}),
      [d.method.toLowerCase()]: {
        operationId: d.id,
        summary: d.summary,
        parameters: parameters(d),
        responses: {
          200: { description: 'OK', content: { 'application/json': { schema: schema(d.response) } } },
          404: { description: 'Unknown entry' },
        },
      },
    };
  }
  return {
    openapi: '3.0.3',
    info: { title: 'AtLapse API', version: '0.1.0', description: 'Reads for the AtLapse front end, answered from Wikipedia and Wikidata through a raw cache and an in-memory model.' },
    paths,
  };
}
