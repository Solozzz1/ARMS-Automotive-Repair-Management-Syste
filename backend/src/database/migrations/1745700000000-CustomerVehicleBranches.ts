import { MigrationInterface, QueryRunner } from 'typeorm';

export class CustomerVehicleBranches1745700000000 implements MigrationInterface {
  name = 'CustomerVehicleBranches1745700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "branches" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "code" varchar(32) NOT NULL,
        "name" varchar(160) NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_branches_code" UNIQUE ("code")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "customers" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "branch_id" integer NOT NULL,
        "full_name" varchar(160) NOT NULL,
        "phone" varchar(40) NOT NULL,
        "email" varchar(160),
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_customers_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_customers_phone" ON "customers" ("phone")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_customers_full_name" ON "customers" ("full_name")
    `);
    await queryRunner.query(`
      CREATE TABLE "vehicles" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "customer_id" integer NOT NULL,
        "branch_id" integer NOT NULL,
        "registration_plate" varchar(32) NOT NULL,
        "vin" varchar(17),
        "make" varchar(80) NOT NULL,
        "model" varchar(80) NOT NULL,
        "year" integer,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_vehicles_customer" FOREIGN KEY ("customer_id") REFERENCES "customers" ("id") ON DELETE CASCADE,
        CONSTRAINT "FK_vehicles_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT,
        CONSTRAINT "UQ_vehicles_branch_plate" UNIQUE ("branch_id", "registration_plate")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_vehicles_vin" ON "vehicles" ("vin")
    `);
    await queryRunner.query(`
      INSERT INTO "branches" ("code", "name") VALUES ('HQ', 'Head Office')
    `);
    await queryRunner.query(`
      INSERT INTO "branches" ("code", "name") VALUES ('BR-02', 'Second Branch')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "vehicles"`);
    await queryRunner.query(`DROP TABLE "customers"`);
    await queryRunner.query(`DROP TABLE "branches"`);
  }
}
