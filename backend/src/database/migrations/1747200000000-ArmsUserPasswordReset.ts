import { MigrationInterface, QueryRunner } from 'typeorm';

export class ArmsUserPasswordReset1747200000000 implements MigrationInterface {
  name = 'ArmsUserPasswordReset1747200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "arms_users" ADD COLUMN "password_reset_email" varchar(160)
    `);
    await queryRunner.query(`
      CREATE TABLE "arms_password_reset_tokens" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "user_id" integer NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "expires_at" datetime NOT NULL,
        "used_at" datetime,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_arms_password_reset_user" FOREIGN KEY ("user_id") REFERENCES "arms_users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_arms_password_reset_token_hash" ON "arms_password_reset_tokens" ("token_hash")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_arms_password_reset_user_id" ON "arms_password_reset_tokens" ("user_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_arms_password_reset_user_id"`);
    await queryRunner.query(`DROP INDEX "IDX_arms_password_reset_token_hash"`);
    await queryRunner.query(`DROP TABLE "arms_password_reset_tokens"`);
    await queryRunner.query(
      `ALTER TABLE "arms_users" DROP COLUMN "password_reset_email"`,
    );
  }
}
