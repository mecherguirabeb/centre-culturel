import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'event_registrations' })
export class EventRegistration {
  @PrimaryGeneratedColumn('identity')
  id!: number;

  @Column({ name: 'event_id', type: 'bigint' })
  eventId!: number;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName!: string;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone?: string | null;

  @Column({ name: 'parent_name', type: 'varchar', length: 150, nullable: true })
  parentName?: string | null;

  @Column({ type: 'text', nullable: true })
  address?: string | null;

  @Column({ type: 'int', default: 0 })
  age!: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender?: string | null;

  @Column({ name: 'place_count', type: 'int', default: 1 })
  placeCount!: number;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ type: 'varchar', length: 30, default: 'pending' })
  status!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;
}
