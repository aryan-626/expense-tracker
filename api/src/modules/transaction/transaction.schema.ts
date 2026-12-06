import { z } from "zod";

export const transactionSchema = z.object({
  amountMinor: z.coerce.bigint().positive()
});
