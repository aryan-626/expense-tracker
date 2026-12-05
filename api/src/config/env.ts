import { z } from "zod";

const requiredMsg = (path: any) => `${path} must be set to a non-empty value before starting the service.`;

const requiredStringSchema = z
  .string({ error: (issue) => requiredMsg(issue.path) })
  .trim()
  .min(1, { error: (issue) => requiredMsg(issue.path), abort: true });

const requiredPortMsg = (path: any) => `${path} must be set to a valid port before starting the service.`;
const invalidPortMsg = (path: any, value: any) => `${path} has an invalid port value '${value}'; expected an integer between 1 and 65535.`;

const requiredPortSchema = z
  .string({ error: (issue) => requiredPortMsg(issue.path) })
  .trim()
  .min(1, { error: (issue) => requiredPortMsg(issue.path), abort: true })
  .refine(
    (val) => {
      const port = Number(val);
      return Number.isInteger(port) && port >= 1 && port <= 65535;
    },
    { error: (issue) => invalidPortMsg(issue.path, issue.input), abort: true }
  )
  .transform(val => Number(val));

const envSchema = z.object({
  API_HOST: requiredStringSchema,
  API_PORT: requiredPortSchema,
  POSTGRES_USER: requiredStringSchema,
  POSTGRES_PASSWORD: requiredStringSchema,
  POSTGRES_DB: requiredStringSchema,
  POSTGRES_HOST: requiredStringSchema,
  POSTGRES_PORT: requiredPortSchema,
  WEB_HOST: requiredStringSchema,
  WEB_PORT: requiredPortSchema,
});

export type Env = z.infer<typeof envSchema>;

function parseEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error(parsed.error.issues.map((issue) => issue.message).join("\n"));
    process.exit(1);
  }

  return parsed.data;
}

export const env = parseEnv();
