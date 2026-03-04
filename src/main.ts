import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { PrismaClientExceptionFilter } from './prisma-client-exception/prisma-client-exception.filter';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
  app.useGlobalPipes(
    new ValidationPipe({
      exceptionFactory: (validationErrors: ValidationError[]) => {
        let errorList = [];

        for (const objError of validationErrors) {
          let arrMessages = [];
          for (const key in objError.constraints) {
            arrMessages.push(objError.constraints[key]);
          }
          errorList.push({
            property: objError.property,
            errors: arrMessages,
          });
        }
        return new BadRequestException({ errors: errorList });
      },
    }),
  );
  //   swagger config
  const swaggerConfig = new DocumentBuilder()
    .setTitle('voice-inspection-backend')
    .setDescription('voice inspection API description')
    .setVersion('3.0')
    .setOpenAPIVersion('3.0')
    .addTag('voice-inspection-backend')
    .build();
  const documentFactory = () =>
    SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api', app, documentFactory, {
    jsonDocumentUrl: 'swagger/json',
  });

  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new PrismaClientExceptionFilter(httpAdapter));
  app.enableCors({});

  app.useStaticAssets(join(process.cwd(), 'uploads'), {
  prefix: '/uploads/',
});

  await app.listen(process.env.PORT ?? 3003);
}
bootstrap();
