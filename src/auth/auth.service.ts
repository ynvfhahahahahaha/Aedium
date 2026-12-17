import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { User } from 'src/users/entities/user.entity';
import { createHash, randomUUID } from 'crypto';
import { type Request } from 'express';
import { Role } from './enums/role.enum';

const HASH_ROUNDS = 10//加密轮数

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService
  ) { }
  ACCESS_SECRET = process.env.JWT_ACCESS_SECRET
  REFRESH_SECRET = process.env.JWT_REFRESH_SECRET
  // 登录
  async signIn(emial: string, pass: string): Promise<{ access_token: string }> {
    // 通过email查user
    const user = await this.usersService.findByEmail(emial);
    if (!user) {
      throw new NotFoundException('User not found')
    }
    // 加密后比对
    const comparedResult = await bcrypt.compare(pass, user.password)
    if (!comparedResult) {
      throw new UnauthorizedException('Invalid credentials');
    }
    // 返回一个JWT token
    return await this.issueTokens(user.id, user.email, user.roles);
  }
  // 注册
  async signUp(email: string, pass: string): Promise<{ access_token: string, refresh_token: string }> {
    const user = await this.usersService.findByEmail(email)

    // 判断用户是否已经存在
    if (user) {
      throw new ConflictException('User already exists')//用户已经被注册了
    }
    // 把密码哈希加盐后存储到数据库
    const hashedPassword = await bcrypt.hash(pass, HASH_ROUNDS)

    // 创建用户
    const createdUser = await this.usersService.create({
      email,
      password: hashedPassword
    })

    return await this.issueTokens(createdUser.id, createdUser.email, createdUser.roles);
  }
  // 刷新token
  async refresh(request: Request) {
    // 从请求头中提取refresh_token
    const refreshToken = this.extractTokenFromHeader(request)
    if (!refreshToken) {
      // 没有refresh_token，抛出错误
      throw new UnauthorizedException('Invalid credentials')
    }

    // 验证refresh_token
    const payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.REFRESH_SECRET// 验证refresh_token的密钥
    })
    // 通过返回的payload能拿到user的id，从数据库中查询user是否存在
    const user = await this.usersService.findOne(Number(payload.sub))
    if (!user.refreshToken) {
      // 没有refresh_token，说明用户没有登录过
      throw new UnauthorizedException('没有refresh_token')
    }
    // 把前端传过来的refresh_token和数据库中的refresh_token比对
    const comparedResult = this.hashRefreshToken(refreshToken) === user.refreshToken

    if (!comparedResult) {
      throw new UnauthorizedException('Invalid credentials')
    }

    return await this.issueTokens(user.id, user.email, user.roles);
  }
  // 退出登录
  async signOut(payload: any) {
    // 更新user的refreshToken为空
    await this.usersService.update(payload.sub, { refreshToken: null })
    return {
      message: 'Sign out successfully'
    }
  }
  // 分发tokens
  private async issueTokens(id: number, email: string, roles: Role[]) {
    const tokens = await this.generateTokenByUser(id, email, roles);
    // 把refresh_token加密后存储到数据库
    const hashedRefreshToken = this.hashRefreshToken(tokens.refresh_token)
    // 更新user的refreshToken
    await this.usersService.update(id, {
      refreshToken: hashedRefreshToken
    });
    return tokens;
  }
  // 加密refresh_token
  private hashRefreshToken(refreshToken: string) {
    return createHash('sha256').update(refreshToken).digest('hex')
  }
  // 生成tokens
  private async generateTokenByUser(id: number, email: string, roles: Role[]) {
    // 如果这两个取不到，抛出错误
    if (!this.ACCESS_SECRET || !this.REFRESH_SECRET) {
      throw new Error('JWT_SECRET is not defined')
    }

    const payload = { sub: id, email, jti: randomUUID(), roles };

    return {
      access_token: await this.jwtService.signAsync(payload, {
        expiresIn: '15m', //15分钟过期
        secret: this.ACCESS_SECRET
      }),
      refresh_token: await this.jwtService.signAsync(payload, {
        expiresIn: '7d', //7天过期
        secret: this.REFRESH_SECRET
      })
    };
  }
  // 从header中提取token
  extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') || []
    return type === 'Bearer' ? token : undefined
  }
}