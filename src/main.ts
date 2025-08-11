import { bootstrapApplication } from '@angular/platform-browser';
import { importProvidersFrom } from '@angular/core';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { AuthInterceptor } from './app/AuthInterceptor';

bootstrapApplication(AppComponent, {
  providers: [
    // bring in common NgModule providers first
    importProvidersFrom(
      HttpClientModule,
      RouterModule.forRoot(routes, { useHash: false })
    ),

    // then add your interceptor provider(s)
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ]
})
.catch(err => console.error(err));
