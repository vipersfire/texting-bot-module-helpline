
/**
 * Verifies that a group name ends on a token boundary in the command body.
 *
 * @param commandBody - Original command body with the `txt` prefix removed.
 * @param messageStartIndex - Index immediately following the matched group name.
 * @returns `true` when the boundary is valid, otherwise `false`.
 */
export const hasValidGroupBoundary = (commandBody: string, messageStartIndex: number): boolean => {
  if (messageStartIndex >= commandBody.length) {
    return true;
  }

  return /\s/.test(commandBody[messageStartIndex]);
};

/**
 * Guards downstream command processing against missing or blank command bodies.
 *
 * @param commandBody - Extracted command body, or `null` if no prefix was found.
 * @param next - Continuation invoked only when the body contains non-whitespace.
 * @param args - Arguments forwarded unchanged to `next`.
 * @returns The continuation's result, or `null` when validation fails.
 */
export const ValidateAndProcessCommandBody = <T, EArgs extends unknown[]>(commandBody: string | null, next: (...args: EArgs) => null | T, ...args: EArgs): T | null => {
    if (commandBody === null) {
        return null;
    }
    
    if (commandBody.length === 0) {
        return null;
    }

    if (!/\S/.test(commandBody)) {
        return null;
    }

    return next(...args);
}