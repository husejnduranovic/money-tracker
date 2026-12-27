-- AlterTable
ALTER TABLE "Space" ADD COLUMN     "savingsGoal" INTEGER;

-- CreateTable
CREATE TABLE "Advice" (
    "spaceId" UUID NOT NULL,
    "factsHash" TEXT NOT NULL,
    "tips" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Advice_pkey" PRIMARY KEY ("spaceId")
);

-- AddForeignKey
ALTER TABLE "Advice" ADD CONSTRAINT "Advice_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "Space"("id") ON DELETE CASCADE ON UPDATE CASCADE;
