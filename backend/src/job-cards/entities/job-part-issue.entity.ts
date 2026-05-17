import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PartEntity } from '../../inventory-parts/entities/part.entity';
import { JobCardEntity } from './job-card.entity';

@Entity({ name: 'job_part_issues' })
export class JobPartIssueEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'job_card_id', type: 'integer' })
  jobCardId!: number;

  @ManyToOne(() => JobCardEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'job_card_id' })
  jobCard!: JobCardEntity;

  @Column({ name: 'part_id', type: 'integer' })
  partId!: number;

  @ManyToOne(() => PartEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'part_id' })
  part!: PartEntity;

  @Column({ name: 'branch_id', type: 'integer' })
  branchId!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  quantity!: string;

  @Column({ name: 'issued_by', type: 'varchar', length: 64 })
  issuedBy!: string;

  @CreateDateColumn({ name: 'issued_at', type: 'datetime' })
  issuedAt!: Date;
}
