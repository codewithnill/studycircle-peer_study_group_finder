// nestfactory is the tool that builds and starts a nestjs application.
import { NestFactory } from '@nestjs/core';
// logger writes messages to the server terminal, with the time and a level such as "error".
import { Logger } from '@nestjs/common';
// configmodule is the part of nestjs that loads backend/.env.
import { ConfigModule } from '@nestjs/config';

// appmodule is the root module. it is the starting point that connects every other module.
import { AppModule } from './app.module';
// configureapp holds the shared setup: cookies, cors, the /api/v1 prefix, the pipes, the reply wrapper and the error filter.
// the e2e tests call the same function, so the tests check the same setup as the real server.
import { configureApp } from './app.setup';
// checkenv looks at every needed setting before the server starts.
import { checkEnv } from './config/env.validation';
// the swagger page that lists every route. it is shown only when the settings allow it.
import { API_DOCS_PATH, isApiDocsOn, setupApiDocs } from './docs/api-docs';

// this function starts the whole backend server.
// it is "async" because creating the app and opening the port take time, and the code waits for them.
async function bootstrap() {
  // wait until backend/.env has been loaded, so the check below can see its values.
  await ConfigModule.envVariablesLoaded;

  // check the settings first. nothing else starts while a setting is wrong.
  const logger = new Logger('Startup');
  const { errors, warnings } = checkEnv(process.env);
  // a warning is shown, and the start goes on.
  for (const warning of warnings) logger.warn(warning);
  if (errors.length > 0) {
    // safety: the messages hold setting names and rules only, never values.
    for (const error of errors) logger.error(error);
    logger.error('the server did not start. fix backend/.env (see backend/.env.example).');
    // exit code 1 tells the computer that the start failed.
    process.exit(1);
  }

  // build the app from the root module. "await" means: wait here until it is ready.
  const app = await NestFactory.create(AppModule);

  // apply the shared setup. it also stops the server at once if FRONTEND_URL is missing.
  // it must run before app.listen(), because nestjs reads these settings while it starts up.
  configureApp(app);

  // safety: off by default, and always off on the live site. it must come after configureapp, so the /api/v1 prefix is listed.
  if (isApiDocsOn(process.env)) {
    setupApiDocs(app);
    logger.log(`the api page is at /${API_DOCS_PATH}`);
  }

  // tell nestjs to listen for the "stop" signal (for example, when ctrl+c is pressed).
  // without this line, onModuleDestroy() in prismaservice never runs,
  // so the database connection is cut off instead of closed cleanly.
  // this stays here and not in configureapp, because only a real running server gets a stop signal.
  app.enableShutdownHooks();

  // start listening for requests. use the port from the environment if it exists, otherwise 3000.
  await app.listen(process.env.PORT ?? 3000);
}

// run the function. "void" means the code does not wait for its result here.
void bootstrap();