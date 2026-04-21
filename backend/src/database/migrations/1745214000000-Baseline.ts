import { MigrationInterface, QueryRunner } from 'typeorm';

export class Baseline1745214000000 implements MigrationInterface {
  name = 'Baseline1745214000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "arms_schema_baseline" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "note" varchar(128) NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);
    await queryRunner.query(`
      INSERT INTO "arms_schema_baseline" ("note") VALUES ('Sprint 1 baseline migration')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "arms_schema_baseline"`);
  }
}
