import { MigrationInterface, QueryRunner } from 'typeorm';

export class InventoryParts1746400000000 implements MigrationInterface {
  name = 'InventoryParts1746400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "parts" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "part_number" varchar(64) NOT NULL,
        "name" varchar(160) NOT NULL,
        "description" text,
        "unit_cost" decimal(12,2) NOT NULL DEFAULT (0),
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_parts_part_number" UNIQUE ("part_number")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "branch_part_stock" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "branch_id" integer NOT NULL,
        "part_id" integer NOT NULL,
        "quantity_on_hand" integer NOT NULL DEFAULT (0),
        "reorder_level" integer NOT NULL DEFAULT (5),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_branch_part_stock_branch_part" UNIQUE ("branch_id", "part_id"),
        CONSTRAINT "FK_branch_part_stock_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_branch_part_stock_part" FOREIGN KEY ("part_id") REFERENCES "parts" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_branch_part_stock_branch" ON "branch_part_stock" ("branch_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_branch_part_stock_part" ON "branch_part_stock" ("part_id")
    `);
    await queryRunner.query(`
      CREATE TABLE "part_transfer_requests" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "part_id" integer NOT NULL,
        "source_branch_id" integer NOT NULL,
        "destination_branch_id" integer NOT NULL,
        "quantity" integer NOT NULL,
        "status" varchar(24) NOT NULL,
        "requested_by" varchar(64) NOT NULL,
        "approved_by" varchar(64),
        "received_by" varchar(64),
        "notes" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_part_transfer_part" FOREIGN KEY ("part_id") REFERENCES "parts" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_part_transfer_source_branch" FOREIGN KEY ("source_branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_part_transfer_destination_branch" FOREIGN KEY ("destination_branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_part_transfer_status" ON "part_transfer_requests" ("status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "part_transfer_requests"`);
    await queryRunner.query(`DROP TABLE "branch_part_stock"`);
    await queryRunner.query(`DROP TABLE "parts"`);
  }
}

