
export class HttpError extends Error {
  constructor(status, code, message, fieldErrors) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}


export function invalid(fieldErrors) {
  return new HttpError(422, 'VALIDATION_ERROR', 'Patikrinkite įvestus duomenis.', fieldErrors);
}

export function missing() {
  return new HttpError(404, 'NOT_FOUND', 'Įrašas nerastas.');
}

export function forbidden() {
  return new HttpError(403, 'FORBIDDEN', 'Šiam veiksmui neturite teisių.');
}

export function errorHandler(logger) {
  return (error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    if (error.type === 'entity.parse.failed') {
      error = new HttpError(400, 'INVALID_JSON', 'Netinkamas JSON.');
    }
    if (error.type === 'entity.too.large') {
      error = new HttpError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Užklausa buvo per didelė (ne payloadinkit plz).',
      );
    }
    if (!(error instanceof HttpError)) {
      logger.error({ event: 'unhandled_error', name: error.name, code: error.code || 'INTERNAL' });
      error = new HttpError(500, 'INTERNAL_ERROR', 'Serverio klaida, pabandykite vėliau.');
    }
    const body = { code: error.code, message: error.message };
    if (error.fieldErrors) {
      body.fieldErrors = error.fieldErrors;
    }
    res.status(error.status).json({ error: body });
  };
}
