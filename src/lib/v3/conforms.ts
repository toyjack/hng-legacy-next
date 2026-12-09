/** Test helper: validate a body against the OpenAPI schema of a v3 path's response. */
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { openapi } from "./openapi";

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: "openapi", components: openapi.components });

export type V3Path = keyof typeof openapi.paths;

/** True when `body` matches the documented schema; logs the first errors otherwise. */
export function conformsTo(path: V3Path, status: string, body: unknown): boolean {
  const responses = openapi.paths[path].get.responses as Record<string, { content: { "application/json": { schema: unknown } } }>;
  const schema = JSON.parse(JSON.stringify(responses[status]!.content["application/json"].schema).replaceAll('"#/components', '"openapi#/components'));
  const validate = ajv.compile(schema);
  const ok = validate(body) as boolean;
  if (!ok) console.error(JSON.stringify(validate.errors?.slice(0, 5), null, 2));
  return ok;
}
