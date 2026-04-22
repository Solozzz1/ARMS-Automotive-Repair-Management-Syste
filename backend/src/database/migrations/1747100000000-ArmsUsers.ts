import { MigrationInterface, QueryRunner } from 'typeorm';

export class ArmsUsers1747100000000 implements MigrationInterface {
  name = 'ArmsUsers1747100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "arms_users" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "login_id" varchar(64) NOT NULL,
        "password_hash" varchar(128) NOT NULL,
        "role" varchar(32) NOT NULL,
        "branch_id" integer NOT NULL,
        "active" integer NOT NULL DEFAULT (1),
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_arms_users_login_id" UNIQUE ("login_id"),
        CONSTRAINT "FK_arms_users_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_arms_users_login_id" ON "arms_users" ("login_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_arms_users_login_id"`);
    await queryRunner.query(`DROP TABLE "arms_users"`);
  }
}
