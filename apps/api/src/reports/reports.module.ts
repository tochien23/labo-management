import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { Order } from '../orders/entities/order.entity';
import { ProductionTask } from '../production/entities/production-task.entity';
import { StockTransaction } from '../stock/entities/stock-transaction.entity';
import { Material } from '../stock/entities/material.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Order, ProductionTask, StockTransaction, Material])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
