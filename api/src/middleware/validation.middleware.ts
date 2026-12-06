import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";
import { AppError } from "../error.js";

export function validate(schema: ZodType) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      const errorMsg = parsed.error.issues.map(issue => `${issue.path}: ${issue.message}`).join('\n');
      next(new AppError('validation', errorMsg));
    } else {
      req.body = parsed.data;
      next();
    }
  }
}
