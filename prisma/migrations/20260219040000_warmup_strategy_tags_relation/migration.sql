-- AlterTable
ALTER TABLE "WarmupStrategy" DROP COLUMN "warmupTags";

-- CreateTable
CREATE TABLE "_TagToWarmupStrategy" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_TagToWarmupStrategy_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_TagToWarmupStrategy_B_index" ON "_TagToWarmupStrategy"("B");

-- AddForeignKey
ALTER TABLE "_TagToWarmupStrategy" ADD CONSTRAINT "_TagToWarmupStrategy_A_fkey" FOREIGN KEY ("A") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TagToWarmupStrategy" ADD CONSTRAINT "_TagToWarmupStrategy_B_fkey" FOREIGN KEY ("B") REFERENCES "WarmupStrategy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
