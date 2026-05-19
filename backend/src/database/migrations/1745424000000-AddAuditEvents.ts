import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuditEvents1745424000000 implements MigrationInterface {
  name = 'AddAuditEvents1745424000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "audit_events" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "eventType" varchar(80) NOT NULL,
        "actorRole" varchar(64) NOT NULL,
        "actorId" varchar(64) NOT NULL,
        "resource" varchar(160) NOT NULL,
        "details" text NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_events"`);
  }
}
