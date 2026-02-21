import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  onSubmit(): void {
    this.error = '';
    if (!this.email.trim() || !this.password) {
      this.error = 'Συμπληρώστε email και κωδικό.';
      return;
    }
    this.loading = true;
    this.auth.login(this.email, this.password).subscribe((result) => {
      this.loading = false;
      if (result.success) {
        this.router.navigate(['/']);
      } else {
        this.error = result.message ?? 'Λάθος στοιχεία. Δοκιμάστε ξανά.';
      }
    });
  }
}
