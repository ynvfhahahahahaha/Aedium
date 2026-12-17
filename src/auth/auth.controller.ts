import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { Public } from './decorator/public.decorator';
import { type Request } from 'express';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  // 登录
  @HttpCode(HttpStatus.OK)// 登录成功返回200状态码
  @Post('login')
  @Public()
  sighIn(@Body() signInDto: SignInDto) {
    return this.authService.signIn(signInDto.email, signInDto.password)
  }

  // 注册
  @HttpCode(HttpStatus.OK)// 登录成功返回200状态码
  @Post('register')
  @Public()
  sighUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto.email, signUpDto.password)
  }

  // 刷新token
  @Get('refresh')
  @Public()
  refreshToken(@Req() req: Request) {
    return this.authService.refresh(req)
  }
  // 退出登录
  @Get('logout')
  @ApiBearerAuth()
  signOut(@Req() req: any) {
    // signOut(@Headers('authorization') authorization: string) {
    return this.authService.signOut(req.user)
  }
}
