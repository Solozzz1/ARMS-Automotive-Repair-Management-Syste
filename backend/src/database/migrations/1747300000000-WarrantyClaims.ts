import { MigrationInterface, QueryRunner } from 'typeorm';

export class WarrantyClaims1747300000000 implements MigrationInterface {
  name = 'WarrantyClaims1747300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "warranty_claims" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "warranty_package_id" integer NOT NULL,
        "status" varchar(20) NOT NULL,
        "rejection_reason" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        "resolved_at" datetime,
        CONSTRAINT "UQ_warranty_claims_package" UNIQUE ("warranty_package_id"),
        CONSTRAINT "FK_warranty_claims_package" FOREIGN KEY ("warranty_package_id") REFERENCES "warranty_packages" ("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "warranty_claims"`);
  }
}
