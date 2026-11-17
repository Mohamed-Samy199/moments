import { ApiError } from '../utils/ApiError.js';

export const validate = (schema, target = 'body') => (req, res, next) => {
  if (!['body', 'params', 'query'].includes(target)) {
    return next(new TypeError(`Unsupported validation target: ${target}`));
  }

  const { error, value } = schema.validate(req[target] ?? {}, {
    abortEarly: false,
    allowUnknown: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const details = error.details.map(({ message, path }) => ({
      field: path.join('.'),
      message: message.replaceAll('"', ''),
    }));
    return next(new ApiError(400, 'Request validation failed.', details));
  }

  Object.defineProperty(req, target, {
    configurable: true,
    enumerable: true,
    writable: true,
    value,
  });
  return next();
};

export default validate;
