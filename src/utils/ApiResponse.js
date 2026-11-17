export class ApiResponse {
  constructor({ statusCode = 200, message = 'OK', data = null, meta = undefined } = {}) {
    this.success = true;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    if (meta !== undefined) this.meta = meta;
  }

  static ok(res, message = 'OK', data = null) {
    return res.status(200).json(new ApiResponse({ statusCode: 200, message, data }));
  }

  static created(res, message = 'Created.', data = null) {
    return res.status(201).json(new ApiResponse({ statusCode: 201, message, data }));
  }
}
