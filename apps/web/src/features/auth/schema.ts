import { z } from "zod";
export const emailSchema = z.string().trim().pipe(z.email());
export const codeSchema = z.string().regex(/^\d{6}$/);
