import { Component }   from '@angular/core';
import { Router }      from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { AuthService } from './auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule,CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  // 👇 Strictly typed form group
  form: FormGroup<{
    username: FormControl<string>;
    password: FormControl<string>;
  }>;

  error = '';

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    // 👇 Use nonNullable control for string values
    this.form = new FormGroup({
      username: this.fb.nonNullable.control('', Validators.required),
      password: this.fb.nonNullable.control('', Validators.required)
    });
  }

  onSubmit() {
  if (this.form.invalid) return;

  const creds = this.form.getRawValue(); // 👈 Correctly typed as { username: string; password: string }

  this.auth.login(creds).subscribe({
    next: () => this.router.navigate(['home']),
    error: e => this.error = e.error?.message || 'Login failed'
  });
}

}
