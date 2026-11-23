import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env from workspace root or current dir
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const dbType = process.env.DATABASE_TYPE || 'postgres';

const rawDbUrl = process.env.DATABASE_URL || (process.env.DATABASE_HOST?.startsWith('postgres') ? process.env.DATABASE_HOST : undefined);

const AppDataSource = new DataSource(
  dbType === 'sqlite'
    ? {
        type: 'sqlite',
        database: process.env.DATABASE_SQLITE_FILE || 'labo.sqlite',
        entities: [path.join(__dirname, '../**/*.entity{.ts,.js}')],
        migrations: [path.join(__dirname, './migrations/*{.ts,.js}')],
        synchronize: false,
      }
    : rawDbUrl
    ? {
        type: 'postgres',
        url: rawDbUrl,
        ssl: { rejectUnauthorized: false }, // Required for Neon / cloud providers
        entities: [path.join(__dirname, '../**/*.entity{.ts,.js}')],
        migrations: [path.join(__dirname, './migrations/*{.ts,.js}')],
        synchronize: false,
      }
    : {
        type: 'postgres',
        host: process.env.DATABASE_HOST || 'localhost',
        port: Number(process.env.DATABASE_PORT) || 5432,
        username: process.env.DATABASE_USER || 'labo',
        password: process.env.DATABASE_PASSWORD || 'labo_pass',
        database: process.env.DATABASE_NAME || 'labo_db',
        entities: [path.join(__dirname, '../**/*.entity{.ts,.js}')],
        migrations: [path.join(__dirname, './migrations/*{.ts,.js}')],
        synchronize: false,
      },
);

export default AppDataSource;
