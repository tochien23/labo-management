import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { StockProcessor } from './stock.processor';
import { Material } from './entities/material.entity';
import { StockTransaction } from './entities/stock-transaction.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Material, StockTransaction]),
    BullModule.registerQueue({ name: 'stock-alerts' }),
    NotificationsModule,
  ],
  controllers: [StockController],
  providers: [StockService, StockProcessor],
  exports: [StockService],
})
export class StockModule {}
