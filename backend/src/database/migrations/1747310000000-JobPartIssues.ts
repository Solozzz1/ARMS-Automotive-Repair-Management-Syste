import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobPartIssues1747310000000 implements MigrationInterface {
  name = 'JobPartIssues1747310000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "job_part_issues" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "job_card_id" integer NOT NULL,
        "part_id" integer NOT NULL,
        "branch_id" integer NOT NULL,
        "quantity" decimal(10,2) NOT NULL,
        "issued_by" varchar(64) NOT NULL,
        "issued_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_job_part_issues_job" FOREIGN KEY ("job_card_id") REFERENCES "job_cards" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_job_part_issues_part" FOREIGN KEY ("part_id") REFERENCES "parts" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_job_part_issues_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_job_part_issues_job" ON "job_part_issues" ("job_card_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "job_part_issues"`);
  }
}
