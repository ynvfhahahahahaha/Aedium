import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from 'src/users/users.module';
import { JwtModule } from '@nestjs/jwt';
import { AuthGuard } from './guards/auth.guard';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    UsersModule,//导入用户模块
    JwtModule.register({
      global: true,//全局模块,可以在任何地方使用
      secret: process.env.JWT_ACCESS_SECRET,//签名密钥。JWT 用这个密钥加密签名；从环境变量 `.env` 读取
      signOptions: { algorithm: 'HS256' },// 使用 HS256 对称加密算法
    })
  ],
  controllers: [AuthController],
  providers: [AuthService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    },
  ]
})

export class AuthModule { }
