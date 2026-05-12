import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { WarrantyClaimStatus } from '../billing-warranty.types';
import { WarrantyPackageEntity } from './warranty-package.entity';

@Entity({ name: 'warranty_claims' })
export class WarrantyClaimEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'warranty_package_id', type: 'integer', unique: true })
  warrantyPackageId!: number;

  @ManyToOne(() => WarrantyPackageEntity, (p) => p.claims, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'warranty_package_id' })
  warrantyPackage!: WarrantyPackageEntity;

  @Column({ type: 'varchar', length: 20 })
  status!: WarrantyClaimStatus;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt!: Date;

  @Column({ name: 'resolved_at', type: 'datetime', nullable: true })
  resolvedAt!: Date | null;
}
