import { Routes }            from '@angular/router';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';
import { HomeComponent } from './home.component';
import { ChatComponent } from './chat.component';
import { AuthGuard } from './auth.guard';


export const routes: Routes = [
  { path: '',         redirectTo: 'login', pathMatch: 'full' },
  { path: 'login',    component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'home',     component: HomeComponent, canActivate: [AuthGuard] },
  { path: 'chat',     component: ChatComponent,   canActivate: [AuthGuard] },
  { path: '**',       redirectTo: 'login' }
];
