import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { IS_PUBLIC_KEY } from '../decorator/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
    private authService: AuthService,
  ) { }
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    // 检查是否为公共路由
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    // 如果是公共的路由就跳过token验证
    if (isPublic) {
      return true
    }
    // 获取request
    const request = context.switchToHttp().getRequest()
    const token = this.authService.extractTokenFromHeader(request)
    if (!token) {
      throw new UnauthorizedException('No token provided')
    }
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_ACCESS_SECRET
      })
      request['user'] = payload
    } catch (error) {
      throw new UnauthorizedException('Invalid token')
    }
    return true
  }
}
