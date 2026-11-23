import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrdersModule } from './orders/orders.module';
import { ProductionModule } from './production/production.module';
import { StockModule } from './stock/stock.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { CustomersModule } from './customers/customers.module';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  imports: [
    // Config
    ConfigModule.forRoot({ isGlobal: true }),

    // Database: PostgreSQL by default, with SQLite support for zero-config local testing
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        const dbType = config.get<string>('DATABASE_TYPE', 'postgres');
        if (dbType === 'sqlite') {
          return {
            type: 'sqlite',
            database: config.get<string>('DATABASE_SQLITE_FILE', 'labo.sqlite'),
            entities: [__dirname + '/**/*.entity{.ts,.js}'],
            synchronize: true,
            logging: false,
          };
        }
        // Support DATABASE_URL or full connection string in DATABASE_HOST
        const databaseUrl = config.get<string>('DATABASE_URL') || 
          (config.get<string>('DATABASE_HOST')?.startsWith('postgres') ? config.get<string>('DATABASE_HOST') : undefined);
        if (databaseUrl) {
          return {
            type: 'postgres',
            url: databaseUrl,
            ssl: { rejectUnauthorized: false }, // Required for Neon / cloud providers
            entities: [__dirname + '/**/*.entity{.ts,.js}'],
            migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
            synchronize: false,
            logging: false,
          };
        }
        return {
          type: 'postgres',
          host: config.get<string>('DATABASE_HOST', 'localhost'),
          port: config.get<number>('DATABASE_PORT', 5432),
          username: config.get<string>('DATABASE_USER', 'labo'),
          password: config.get<string>('DATABASE_PASSWORD', 'labo_pass'),
          database: config.get<string>('DATABASE_NAME', 'labo_db'),
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
          synchronize: process.env.NODE_ENV !== 'production',
          logging: process.env.NODE_ENV === 'development',
        };
      },
      inject: [ConfigService],
    }),

    // Queue: Redis BullMQ
    // Supports REDIS_URL (Upstash TLS) or individual REDIS_HOST/PORT
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL');
        if (redisUrl) {
          return { url: redisUrl };
        }
        return {
          redis: {
            host: config.get('REDIS_HOST', 'localhost'),
            port: config.get<number>('REDIS_PORT', 6379),
          },
        };
      },
      inject: [ConfigService],
    }),

    // Feature modules
    AuthModule,
    UsersModule,
    CustomersModule,
    OrdersModule,
    ProductionModule,
    StockModule,
    ReportsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
