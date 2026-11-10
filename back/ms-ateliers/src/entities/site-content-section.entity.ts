import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'site_content_sections' })
export class SiteContentSection {
  @PrimaryColumn({ name: 'section', type: 'varchar', length: 40 })
  section!: string;

  @Column({ type: 'jsonb' })
  items!: unknown[];

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;
}
