class UseCaseError extends Error {
  constructor(status, code, message, params = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

const ERROR_PREFIX = "ctenarsky-list/";

module.exports = { UseCaseError, ERROR_PREFIX };
