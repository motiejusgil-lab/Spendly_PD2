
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

