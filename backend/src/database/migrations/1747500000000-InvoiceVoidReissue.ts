import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Allows multiple invoices per job card when earlier rows are void:
 * drops table-level UNIQUE(job_card_id) and adds a partial unique index.
 */
export class InvoiceVoidReissue1747500000000 implements MigrationInterface {
  name = 'InvoiceVoidReissue1747500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`PRAGMA foreign_keys = OFF`);
    await queryRunner.query(`
      CREATE TABLE "invoices_new" (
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
        CONSTRAINT "FK_invoices_job_card" FOREIGN KEY ("job_card_id") REFERENCES "job_cards" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_customer" FOREIGN KEY ("customer_id") REFERENCES "customers" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_vehicle" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_invoices_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      INSERT INTO "invoices_new" (
        "id", "invoice_number", "job_card_id", "customer_id", "vehicle_id", "branch_id",
        "status", "subtotal", "tax_rate_percent", "tax_amount", "total",
        "issued_by", "issued_at", "created_at", "updated_at"
      )
      SELECT
        "id", "invoice_number", "job_card_id", "customer_id", "vehicle_id", "branch_id",
        "status", "subtotal", "tax_rate_percent", "tax_amount", "total",
        "issued_by", "issued_at", "created_at", "updated_at"
      FROM "invoices"
    `);
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`ALTER TABLE "invoices_new" RENAME TO "invoices"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_invoices_job_card_active"
      ON "invoices" ("job_card_id")
      WHERE "status" != 'void'
    `);
    await queryRunner.query(`PRAGMA foreign_keys = ON`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_invoices_job_card_active"`);
    await queryRunner.query(`PRAGMA foreign_keys = OFF`);
    await queryRunner.query(`
      CREATE TABLE "invoices_legacy" (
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
      INSERT INTO "invoices_legacy" (
        "id", "invoice_number", "job_card_id", "customer_id", "vehicle_id", "branch_id",
        "status", "subtotal", "tax_rate_percent", "tax_amount", "total",
        "issued_by", "issued_at", "created_at", "updated_at"
      )
      SELECT
        "id", "invoice_number", "job_card_id", "customer_id", "vehicle_id", "branch_id",
        "status", "subtotal", "tax_rate_percent", "tax_amount", "total",
        "issued_by", "issued_at", "created_at", "updated_at"
      FROM "invoices"
    `);
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`ALTER TABLE "invoices_legacy" RENAME TO "invoices"`);
    await queryRunner.query(`PRAGMA foreign_keys = ON`);
  }
}
