import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorator/roles.decorator";
import { Role } from "../enums/role.enum";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(
    context: ExecutionContext,
  ): boolean {
    // 从上下文获取路由装饰器中的角色
    const requestdRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    // 如果没有指定角色，允许所有用户访问
    if (!requestdRoles) {
      return true
    }
    // 从请求中获取用户信息
    const { user } = context.switchToHttp().getRequest()
    return requestdRoles.some((role) => user.roles?.includes(role))
  }
}