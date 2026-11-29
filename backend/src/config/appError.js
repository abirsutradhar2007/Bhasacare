export class AppError extends Error {
  constructor(message, { code = "INTERNAL_ERROR", service = null, status = 500 } = {}) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.service = service;
    this.status = status;
  }

  toResponse() {
    return {
      success: false,
      code: this.code,
      ...(this.service ? { service: this.service } : {}),
      message: this.message,
    };
  }
}

export function serviceNotConfigured(service, message) {
  return new AppError(message, {
    code: "SERVICE_NOT_CONFIGURED",
    service,
    status: 503,
  });
}
