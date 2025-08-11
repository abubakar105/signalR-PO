import { Component } from '@angular/core';
import { Router }    from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  template: `
    <div class="home">
      <h1>Welcome!</h1>
      <button (click)="goChat()">Go to Chat</button>
      <button (click)="logout()">Logout</button>
    </div>
  `,
  styles: [`
    .home { text-align: center; margin-top: 100px; }
    button { margin: 8px; padding: 8px 16px; }
  `]
})
export class HomeComponent {
  constructor(private router: Router, private auth: AuthService) {}
  goChat() { this.router.navigate(['chat']); }
  logout() { this.auth.logout(); this.router.navigate(['login']); }
}
