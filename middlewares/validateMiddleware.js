import { z } from 'zod';

const validateTarget = (target, schema) => (req, res, next) => {
  const result = schema.safeParse(req[target]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || target,
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: errors[0]?.message || 'Validation failed',
      errors,
    });
  }

  req[target] = result.data;
  next();
};

export const validateBody = (schema) => validateTarget('body', schema);
export const validateParams = (schema) => validateTarget('params', schema);
export const validateQuery = (schema) => validateTarget('query', schema);

export const objectIdParamSchema = (paramName = 'id') =>
  z.object({
    [paramName]: z
      .string()
      .regex(/^[a-f\d]{24}$/i, { message: `Invalid ${paramName} format` }),
  });
