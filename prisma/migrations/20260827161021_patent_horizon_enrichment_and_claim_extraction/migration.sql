-- AlterTable
ALTER TABLE "Analysis" ADD COLUMN     "claimElementBreakdown" JSONB,
ADD COLUMN     "regulatoryEnrichment" JSONB;

-- AlterTable
ALTER TABLE "Patent" ADD COLUMN     "phEnrichment" JSONB,
ADD COLUMN     "phEnrichmentCheckedAt" TIMESTAMP(3);
