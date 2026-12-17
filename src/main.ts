import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: false
  });

  // 接口文档
  // const config = new DocumentBuilder()
  //   .setTitle('Aedium API')// 文档标题
  //   .setDescription('The Aedium API')// 文档描述
  //   .setVersion('1.0')// 文档版本
  //   .addBearerAuth()
  //   .build();// 构建文档
  // const documentFactory = SwaggerModule.createDocument(app, config);
  // SwaggerModule.setup('api', app, documentFactory, {
  //   jsonDocumentUrl: 'swagger/json'
  // });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,//白名单过滤,dto中没有的属性,不会被赋值
      forbidNonWhitelisted: true,//禁止白名单以外字段,如果dto中没有的属性,会抛出异常
      transform: true,//自动转换实例,将请求体中的数据转换为dto实例
      transformOptions: { enableImplicitConversion: true },//隐式类型转换
    })
  )
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
