ALTER TABLE "quotation" ADD COLUMN "header_fields" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tax_invoice" ADD COLUMN "header_fields" jsonb DEFAULT '[]'::jsonb NOT NULL;