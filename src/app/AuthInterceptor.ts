import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const apiBase = environment.apiUrl;

    // 1) Only attach to requests that are to your API base.
    //    This prevents sending your token to 3rd-party domains.
    if (!req.url.startsWith(apiBase)) {
      return next.handle(req);
    }

    // 2) Skip endpoints that shouldn't have the token attached
    //    (negotiate for SignalR, login, register etc.)
    if (req.url.includes('/negotiate') || req.url.includes('/Auth/login') || req.url.includes('/Auth/register')) {
      return next.handle(req);
    }

    // 3) Get token from your AuthService (which reads localStorage)
    const token = this.auth.token;
    if (!token) {
      return next.handle(req);
    }

    // 4) Clone and attach Authorization header
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    return next.handle(authReq);
  }
}
