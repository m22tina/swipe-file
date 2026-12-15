import { z } from "zod";
import { DISCIPLINES } from "../config/settings";
import { FONTS, BACKGROUNDS } from "./appearance";

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "Use an http or https address");

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .url()
  .refine((u) => /^https:\/\//i.test(u), "Webhook addresses must start with https://");

export const DisciplineSchema = z.enum(DISCIPLINES);

export const AppearanceSchema = z.object({
  style: z.enum(["neo-brutalist", "ultra-modern", "gradient-glow", "editorial"]),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  background: z.enum(Object.keys(BACKGROUNDS) as [string, ...string[]]),
  headingFont: z.enum(FONTS),
  bodyFont: z.enum(FONTS),
  corners: z.enum(["square", "soft", "round"]),
  borders: z.enum(["none", "thin", "bold"]),
  shadows: z.enum(["none", "soft", "hard"]),
  density: z.enum(["compact", "comfortable", "spacious"]),
});

export const WebhookSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  url: httpsUrl,
});

export const SettingsPatch = z
  .object({
    disciplines: z.array(DisciplineSchema).min(1).max(DISCIPLINES.length),
    webhooks: z.array(WebhookSchema).max(10),
    digestEnabled: z.boolean(),
    appearance: AppearanceSchema,
  })
  .partial();

export const NewSource = z.object({
  name: z.string().trim().min(1).max(80),
  url: httpUrl,
  type: z.enum(["Company", "Institute", "Person"]),
  disciplines: z.array(DisciplineSchema).min(1),
  official: z.boolean(),
});

export const SourcePatch = NewSource.partial().extend({
  id: z.string().min(1).max(80),
  enabled: z.boolean().optional(),
  feedUrl: httpUrl.nullable().optional(),
});
