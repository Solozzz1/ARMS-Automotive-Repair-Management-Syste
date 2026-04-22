import { MigrationInterface, QueryRunner } from 'typeorm';

export class BillingWarranty1747000000000 implements MigrationInterface {
  name = 'BillingWarranty1747000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "invoices" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "invoice_number" varchar(32) NOT NULL,
        "job_card_id" integer NOT NULL,
        "customer_id" integer NOT NULL,
        "vehicle_id" integer NOT NULL,
        "branch_id" integer NOT NULL,
        "status" varchar(16) NOT NULL DEFAULT ('issued'),
        "subtotal" decimal(12,2) NOT NULL DEFAULT (0),
        "tax_rate_percent" decimal(6,2) NOT NULL DEFAULT (0),
        "tax_amount" decimal(12,2) NOT NULL DEFAULT (0),
        "total" decimal(12,2) NOT NULL DEFAULT (0),
        "issued_by" varchar(64) NOT NULL,
        "issued_at" datetime NOT NULL DEFAULT (datetime('now')),
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_invoices_invoice_number" UNIQUE ("invoice_number"),
        CONSTRAINT "UQ_invoices_job_card" UNIQUE ("job_card_id"),
        CONSTRAINT "FK_invoices_job_card" FOREIGN KEY ("job_card_id") REFERENCES "job_cards" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_customer" FOREIGN KEY ("customer_id") REFERENCES "customers" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_vehicle" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "invoice_line_items" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "invoice_id" integer NOT NULL,
        "line_type" varchar(16) NOT NULL,
        "description" varchar(240) NOT NULL,
        "quantity" decimal(10,2) NOT NULL DEFAULT (1),
        "unit_price" decimal(12,2) NOT NULL DEFAULT (0),
        "line_total" decimal(12,2) NOT NULL DEFAULT (0),
        CONSTRAINT "FK_invoice_lines_invoice" FOREIGN KEY ("invoice_id") REFERENCES "invoices" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_invoice_lines_invoice" ON "invoice_line_items" ("invoice_id")
    `);
    await queryRunner.query(`
      CREATE TABLE "warranty_packages" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "package_reference" varchar(32) NOT NULL,
        "invoice_id" integer NOT NULL,
        "job_card_id" integer NOT NULL,
        "status" varchar(16) NOT NULL DEFAULT ('generated'),
        "evidence_json" text NOT NULL,
        "generated_by" varchar(64) NOT NULL,
        "generated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_warranty_packages_reference" UNIQUE ("package_reference"),
        CONSTRAINT "UQ_warranty_packages_invoice" UNIQUE ("invoice_id"),
        CONSTRAINT "FK_warranty_packages_invoice" FOREIGN KEY ("invoice_id") REFERENCES "invoices" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_warranty_packages_job_card" FOREIGN KEY ("job_card_id") REFERENCES "job_cards" ("id") ON DELETE RESTRICT
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "warranty_packages"`);
    await queryRunner.query(`DROP TABLE "invoice_line_items"`);
    await queryRunner.query(`DROP TABLE "invoices"`);
  }
}
