import ApiError from '../lib/ApiError.js';

const formatIssues = (issues) =>
  issues.map((i) => ({
    field: i.path.join('.') || undefined,
    message: i.message,
  }));

// validate({ body: schema, query: schema, params: schema })
// Parsed (and stripped/coerced) values replace the originals so controllers
// only ever see data that went through the schema.
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['params', 'query', 'body']) {
    const schema = schemas[key];
    if (!schema) continue;

    const result = schema.safeParse(req[key] ?? {});
    if (!result.success) {
      return next(ApiError.badRequest('Some fields need your attention', formatIssues(result.error.issues)));
    }
    req[key] = result.data;
  }
  next();
};
