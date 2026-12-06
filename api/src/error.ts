import { NextFunction, Request, Response } from "express";

type AppErrorKind = "validation" | "not_found";

export class AppError extends Error {
  constructor(
    public readonly kind: AppErrorKind,
    message: string,
  ) {
    super(message);
  }
}

function getStatusFromAppErrorKind(kind: AppErrorKind): number {
  switch (kind) {
    case "validation":
      return 400;
    case "not_found":
      return 404;
  }
}

export function errorHandler() {
  return (err: unknown, _request: Request, response: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      console.error(`${err.kind}: ${err.message}`);
      return response.status(getStatusFromAppErrorKind(err.kind)).json();
    }

    console.log(String(err));
    return response.status(500).json();
  };
}
