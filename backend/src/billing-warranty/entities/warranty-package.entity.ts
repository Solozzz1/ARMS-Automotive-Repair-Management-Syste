import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InvoiceEntity } from './invoice.entity';
import { JobCardEntity } from '../../job-cards/entities/job-card.entity';
import type { WarrantyPackageStatus } from '../billing-warranty.types';
import { WarrantyClaimEntity } from './warranty-claim.entity';

@Entity({ name: 'warranty_packages' })
export class WarrantyPackageEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    name: 'package_reference',
    type: 'varchar',
    length: 32,
    unique: true,
  })
  packageReference!: string;

  @Column({ name: 'invoice_id', type: 'integer', unique: true })
  invoiceId!: number;

  @ManyToOne(() => InvoiceEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'invoice_id' })
  invoice!: InvoiceEntity;

  @Column({ name: 'job_card_id', type: 'integer' })
  jobCardId!: number;

  @ManyToOne(() => JobCardEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'job_card_id' })
  jobCard!: JobCardEntity;

  @Column({ type: 'varchar', length: 16, default: 'generated' })
  status!: WarrantyPackageStatus;

  @Column({ name: 'evidence_json', type: 'text' })
  evidenceJson!: string;

  @Column({ name: 'generated_by', type: 'varchar', length: 64 })
  generatedBy!: string;

  @CreateDateColumn({ type: 'datetime', name: 'generated_at' })
  generatedAt!: Date;

  @OneToMany(() => WarrantyClaimEntity, (c) => c.warrantyPackage)
  claims?: WarrantyClaimEntity[];
}
