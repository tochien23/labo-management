import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { StockTransactionType } from '@labo/shared';
import { Material } from './material.entity';
import { User } from '../../database/entities/user.entity';

@Entity('stock_transactions')
export class StockTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Material, (material) => material.transactions)
  @JoinColumn({ name: 'material_id' })
  material: Material;

  @Column()
  material_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  created_by: User;

  @Column()
  created_by_id: string;

  @Column({ type: 'enum', enum: StockTransactionType })
  type: StockTransactionType;

  @Column({ type: 'decimal', precision: 15, scale: 3 })
  quantity: number;

  @Column({ nullable: true })
  reference: string;

  @Column({ type: 'text', nullable: true })
  note: string;

  @Column({ type: 'decimal', precision: 15, scale: 3 })
  quantity_before: number;

  @Column({ type: 'decimal', precision: 15, scale: 3 })
  quantity_after: number;

  @CreateDateColumn()
  created_at: Date;
}
