import { invalidToolArgumentsError, validateToolArguments } from './tool-validate.js';

interface ToolCall {
  function?: { name?: string; arguments?: string };
}

interface ToolTurn {
  provider: string;
  finishReason?: string | null;
  outputTokens?: number;
  maxTokens?: number;
}

/**
 * An Anthropic tool_use is executable, not a best-effort preview of JSON.
 * Always validate before emitting ANY call in the turn. This is independent
 * of the optional schema-verdict setting on the other API surfaces.
 * Never invent a missing content field or silently drop a broken sibling call.
 */
export function assertAnthropicToolIntegrity(
  calls: ToolCall[], schemas: Map<string, unknown>, turn: ToolTurn,
): void {
  if (calls.length === 0) return;
  const reasons: string[] = [];
  if (turn.finishReason === 'length') {
    reasons.push('tool call output was truncated at the output token limit; split the work into smaller Write/Edit calls');
  }
  for (const call of calls) {
    const name = call.function?.name;
    if (!name || !schemas.has(name)) {
      reasons.push('response contains an undeclared tool');
      continue;
    }
    const args = call.function?.arguments;
    let input: unknown;
    try { input = JSON.parse(args ?? ''); }
    catch {
      reasons.push(`${name}: arguments are incomplete or invalid JSON`);
      continue;
    }
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      reasons.push(`${name}: arguments must be a JSON object`);
      continue;
    }
    const schema = schemas.get(name);
    // Check declared top-level requirements even if a vendor-specific schema
    // cannot be compiled by Ajv (which intentionally fails open in that case).
    const required = (schema as { required?: unknown } | undefined)?.required;
    const missing = Array.isArray(required)
      ? required.filter((key): key is string => typeof key === 'string' && !Object.hasOwn(input as object, key))
      : [];
    if (missing.length) {
      reasons.push(`${name}: missing required parameter(s): ${missing.slice(0, 5).join(', ')}`);
      continue;
    }
    const verdict = validateToolArguments(name, args!, schema);
    if (!verdict.ok) reasons.push(verdict.reason);
  }
  if (!reasons.length) return;
  // Metadata only: never log generated file contents, arguments or credentials.
  const detail = [
    `finish_reason=${turn.finishReason ?? 'unknown'}`,
    `output_tokens=${turn.outputTokens ?? 'unknown'}`,
    `requested_max_tokens=${turn.maxTokens ?? 'unknown'}`,
  ].join(', ');
  const error = invalidToolArgumentsError(turn.provider, reasons);
  error.message += ` [${detail}]`;
  throw Object.assign(error, { toolCallIntegrityFailure: true });
}
