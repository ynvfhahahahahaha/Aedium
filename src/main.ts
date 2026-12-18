import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  try {
    console.log('🚀 开始创建 Nest App...');
    const app = await NestFactory.create(AppModule);
    console.log('✅ Nest App 创建成功，开始配置全局pipe');

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.enableCors();

    const port = process.env.PORT ?? 3000;
    await app.listen(port, '0.0.0.0');
    console.log(`✅ Server listening on http://127.0.0.1:${port}`);
  } catch (err) {
    console.error('❌ 启动失败：', err);
  }
}

bootstrap();
