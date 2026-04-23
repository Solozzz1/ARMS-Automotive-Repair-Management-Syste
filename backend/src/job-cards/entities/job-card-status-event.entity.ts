import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { JobCardEntity } from './job-card.entity';
import type { JobCardStatus } from '../job-card.types';

@Entity({ name: 'job_card_status_events' })
export class JobCardStatusEventEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'job_card_id', type: 'integer' })
  jobCardId!: number;

  @ManyToOne(() => JobCardEntity, (jobCard) => jobCard.statusEvents, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_card_id' })
  jobCard!: JobCardEntity;

  @Column({ name: 'from_status', type: 'varchar', length: 24 })
  fromStatus!: JobCardStatus;

  @Column({ name: 'to_status', type: 'varchar', length: 24 })
  toStatus!: JobCardStatus;

  @Column({ name: 'actor_id', type: 'varchar', length: 64 })
  actorId!: string;

  @Column({ name: 'actor_role', type: 'varchar', length: 64 })
  actorRole!: string;

  @Column({ type: 'text', nullable: true })
  comment!: string | null;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;
}
