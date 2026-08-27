import { z } from "zod";

// One patent as supplied by the client: either a number to fetch, or
// pasted text supplied directly (or both — a number is tried first, and
// pastedText is used only as the fallback if the fetch comes back empty).
export const PatentEntrySchema = z
  .object({
    patentNumber: z.string().trim().min(1).optional(),
    pastedTitle: z.string().trim().min(1).optional(),
    pastedClaimsText: z.string().trim().min(1).optional(),
    pastedDescriptionText: z.string().trim().min(1).optional(),
  })
  .refine((entry) => entry.patentNumber || entry.pastedClaimsText, {
    message: "Provide either a patent number or pasted claims text.",
  });

// v1's pairwise comparison is the N=1 case of this: subject + exactly one
// reference reproduces the original two-patent comparison exactly (same
// prompting depth, same base price). See the v1.1 plan for why this
// replaced the old symmetric `patents: PatentEntry[2-6]` shape.
export const MAX_REFERENCES = 10;

export const CreateAnalysisRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("SINGLE_PATENT"),
    patents: z.array(PatentEntrySchema).length(1),
  }),
  z.object({
    mode: z.literal("COMPARISON"),
    subject: PatentEntrySchema,
    references: z.array(PatentEntrySchema).min(1).max(MAX_REFERENCES),
  }),
  z.object({
    mode: z.literal("PATENT_VS_PRODUCT"),
    patents: z.array(PatentEntrySchema).length(1),
    accusedProductDescription: z.string().trim().min(1),
  }),
]);

export type CreateAnalysisRequest = z.infer<typeof CreateAnalysisRequestSchema>;
