import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface AuditRecord {
  timestamp: string;
  userId?: string;
  userRole?: string;
  method: string;
  url: string;
  statusCode: number;
  durationMs: number;
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditTrail');
  public static readonly memoryLogs: AuditRecord[] = [];

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    const method = req.method;
    const url = req.url;
    const start = Date.now();

    return next.handle().pipe(
      tap(() => {
        const res = context.switchToHttp().getResponse();
        const duration = Date.now() - start;
        const record: AuditRecord = {
          timestamp: new Date().toISOString(),
          userId: user?.id,
          userRole: user?.role,
          method,
          url,
          statusCode: res.statusCode,
          durationMs: duration,
        };

        AuditLogInterceptor.memoryLogs.push(record);
        if (AuditLogInterceptor.memoryLogs.length > 500) {
          AuditLogInterceptor.memoryLogs.shift();
        }

        if (['POST', 'PATCH', 'DELETE'].includes(method)) {
          this.logger.log(
            `[AUDIT] ${method} ${url} by User:${user?.email || 'Anonymous'} (${user?.role || 'None'}) - Status:${res.statusCode} (${duration}ms)`,
          );
        }
      }),
    );
  }
}

