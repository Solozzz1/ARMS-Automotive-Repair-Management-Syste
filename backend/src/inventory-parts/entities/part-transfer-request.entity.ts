import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BranchEntity } from '../../customer-vehicle/entities/branch.entity';
import { PartEntity } from './part.entity';
import type { PartTransferStatus } from '../inventory-parts.types';

@Entity({ name: 'part_transfer_requests' })
export class PartTransferRequestEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'part_id', type: 'integer' })
  partId!: number;

  @ManyToOne(() => PartEntity, (part) => part.transferRequests, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'part_id' })
  part!: PartEntity;

  @Column({ name: 'source_branch_id', type: 'integer' })
  sourceBranchId!: number;

  @ManyToOne(() => BranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'source_branch_id' })
  sourceBranch!: BranchEntity;

  @Column({ name: 'destination_branch_id', type: 'integer' })
  destinationBranchId!: number;

  @ManyToOne(() => BranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'destination_branch_id' })
  destinationBranch!: BranchEntity;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ type: 'varchar', length: 24 })
  status!: PartTransferStatus;

  @Column({ name: 'requested_by', type: 'varchar', length: 64 })
  requestedBy!: string;

  @Column({ name: 'approved_by', type: 'varchar', length: 64, nullable: true })
  approvedBy!: string | null;

  @Column({ name: 'received_by', type: 'varchar', length: 64, nullable: true })
  receivedBy!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime', name: 'updated_at' })
  updatedAt!: Date;
}
