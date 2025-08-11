import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { AuthService } from './auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule,CommonModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  form: FormGroup<{
    userName: FormControl<string>;
    displayName: FormControl<string>;
    password: FormControl<string>;
  }>;

  error = '';

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    this.form = this.fb.nonNullable.group({
      userName: ['', Validators.required],
      displayName: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  onSubmit() {
    if (this.form.invalid) return;

    const registerDto = this.form.getRawValue(); // { userName, displayName, password }

    this.auth.register(registerDto).subscribe({
      next: () => this.router.navigate(['home']),
      error: e => (this.error = e.error?.message || 'Registration failed')
    });
  }
}
