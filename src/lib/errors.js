export class CliError extends Error {
  constructor(code, message, options = {}) {
    super(message);
    this.name = "CliError";
    this.code = code;
    this.exitCode = options.exitCode ?? 1;
    this.details = options.details ?? null;
  }
}

export function normalizeError(error) {
  if (error instanceof CliError) {
    return error;
  }

  return new CliError("UNEXPECTED_ERROR", error?.message || String(error), {
    exitCode: 1,
  });
}
