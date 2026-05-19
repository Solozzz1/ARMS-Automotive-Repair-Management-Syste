import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { ArmsRole } from '../auth-types';

@Entity({ name: 'arms_users' })
export class ArmsUserEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'login_id', type: 'varchar', length: 64, unique: true })
  loginId!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 128 })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 32 })
  role!: ArmsRole;

  @Column({ name: 'branch_id', type: 'integer' })
  branchId!: number;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  /** Optional email for password-reset links (staff self-service). */
  @Column({
    name: 'password_reset_email',
    type: 'varchar',
    length: 160,
    nullable: true,
  })
  passwordResetEmail!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
