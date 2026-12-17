-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "stockReleased" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'General',
ADD COLUMN     "stock" INTEGER NOT NULL DEFAULT 50;

-- CreateIndex
CREATE INDEX "Product_category_idx" ON "Product"("category");
