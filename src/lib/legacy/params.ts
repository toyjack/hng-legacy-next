/**
 * PHP `rawurldecode`: %XX sequences become bytes (read as UTF-8), malformed
 * escapes stay as they are, and "+" is left alone.
 */
export function rawUrlDecode(segment: string): string {
  return segment.replace(/(?:%[0-9a-fA-F]{2})+/g, (run) => {
    const bytes = new Uint8Array(run.length / 3);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(run.slice(i * 3 + 1, i * 3 + 3), 16);
    return new TextDecoder().decode(bytes);
  });
}

/**
 * The raw path segments after `prefix`, decoded like Laravel route parameters.
 * Reading the URL directly avoids depending on how the framework decodes params.
 */
export function legacySegments(request: Request, prefix: string): string[] {
  const path = new URL(request.url).pathname;
  const rest = path.startsWith(prefix) ? path.slice(prefix.length) : "";
  return rest.split("/").filter((s) => s !== "").map(rawUrlDecode);
}
