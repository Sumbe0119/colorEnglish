import { Injectable, ExecutionContext, HttpException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { IS_OPTIONAL_AUTH_KEY } from '../decorators/optional-auth.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context);
  }

  /** validate() дотроос шидсэн HttpException-ийг (409 SESSION_ACTIVE_LIMIT гэх мэт) хэвээр нь дамжуулна. */
  handleRequest<TUser = any>(err: any, user: any, info: any, context: ExecutionContext, status?: any): TUser {
    // @OptionalAuth(): Authorization header огт байхгүй үед л зочноор (user = null) үргэлжилнэ.
    // Header байгаа ч token хүчингүй / хугацаа дууссан / session хасагдсан бол энгийн хамгаалалттай route шиг алдаа шиднэ
    // (frontend-ийн 401→refresh ажиллаж, нэвтэрсэн хэрэглэгч зочны өгөгдөл харахгүй).
    if ((err || !user) && this.isOptionalAuth(context) && !this.hasAuthorizationHeader(context)) return null as TUser;
    if (err instanceof HttpException) throw err;
    return super.handleRequest(err, user, info, context, status);
  }

  private hasAuthorizationHeader(context: ExecutionContext): boolean {
    const header = context.switchToHttp().getRequest()?.headers?.authorization;
    return typeof header === 'string' && header.trim().length > 0;
  }

  private isOptionalAuth(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(IS_OPTIONAL_AUTH_KEY, [context.getHandler(), context.getClass()]) ===
      true
    );
  }
}
