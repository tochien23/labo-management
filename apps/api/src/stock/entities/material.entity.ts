import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, OneToMany,
} from 'typeorm';
import { StockTransaction } from './stock-transaction.entity';

@Entity('materials')
export class Material {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  sku: string;

  @Column({ default: 'cái' })
  unit: string;

  @Column({ type: 'decimal', precision: 15, scale: 3, default: 0 })
  quantity: number;

  @Column({ type: 'decimal', precision: 15, scale: 3, default: 0 })
  min_threshold: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  unit_price: number;

  @Column({ nullable: true })
  supplier: string;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => StockTransaction, (tx) => tx.material)
  transactions: StockTransaction[];
}
