// imports: "Injectable" lets nestjs create this class and hand it to other classes.
// "OnModuleInit" and "OnModuleDestroy" are hooks: they let the class run code when the app starts and stops.
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
// import: "ConfigService" reads the values from the .env file safely.
import { ConfigService } from '@nestjs/config';
// import: the generated prisma client. it must come from src/generated/prisma, never from @prisma/client.
import { PrismaClient } from '../generated/prisma/client';
// import: the shared helper that builds the postgresql adapter with the utc setting.
import { createPostgresAdapter } from './postgres-adapter';

// @Injectable() tells nestjs that this class can be created by nestjs and given to other classes (dependency injection).
@Injectable()
// the one shared database connection of the app. every service asks nestjs for this class instead of building its own.
// it extends PrismaClient, so it has every database method (findMany, create, $transaction, and so on).
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // the constructor runs once, when nestjs creates the service. it sets up the connection.
  constructor(configService: ConfigService) {
    // read the database link from the .env file.
    const databaseUrl = configService.get<string>('DATABASE_URL');

    // safety: never print or log the link. it contains the database password.
    // a missing link means the .env file is wrong, so the app stops at once with a clear message.
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is missing. Please check your .env file.');
    }

    // build the adapter with the shared helper, so this connection always runs on utc time.
    // without it, every stored time would move by the time zone of the database server (see postgres-adapter.ts).
    const adapter = createPostgresAdapter(databaseUrl);

    // hand the adapter to the parent class (PrismaClient). "super" must be called before "this" is used.
    super({ adapter });
  }

  // runs once when the app starts: opens the database connection.
  async onModuleInit() {
    await this.$connect();
  }

  // runs once when the app stops: closes the database connection, so the process can end cleanly.
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
