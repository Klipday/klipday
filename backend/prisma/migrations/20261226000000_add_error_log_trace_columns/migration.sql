-- DropIndex
DROP INDEX "error_logs_status_code_idx";

-- AlterTable
ALTER TABLE "error_logs" ADD COLUMN     "call_chain" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "error_code" TEXT,
ADD COLUMN     "handler_name" TEXT,
ADD COLUMN     "source_location" TEXT;

-- CreateIndex
CREATE INDEX "error_logs_handler_name_created_at_idx" ON "error_logs"("handler_name", "created_at" DESC);

-- CreateIndex
CREATE INDEX "error_logs_function_name_created_at_idx" ON "error_logs"("function_name", "created_at" DESC);

-- CreateIndex
CREATE INDEX "error_logs_account_id_created_at_idx" ON "error_logs"("account_id", "created_at" DESC);

