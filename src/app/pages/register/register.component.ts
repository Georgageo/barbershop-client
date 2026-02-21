import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent {
  email = '';
  password = '';
  firstName = '';
  lastName = '';
  phone = '';
  error = '';
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router,
  ) {}

  onSubmit(): void {
    this.error = '';
    if (!this.email.trim() || !this.password || !this.firstName.trim() || !this.lastName.trim()) {
      this.error = 'Συμπληρώστε όλα τα υποχρεωτικά πεδία.';
      return;
    }
    if (this.password.length < 6) {
      this.error = 'Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.';
      return;
    }
    this.loading = true;
    this.auth
      .register({
        email: this.email.trim(),
        password: this.password,
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        phone: this.phone.trim() || undefined,
      })
      .subscribe((result) => {
        this.loading = false;
        if (result.success) {
          this.router.navigate(['/']);
        } else {
          this.error = result.message ?? 'Σφάλμα εγγραφής. Δοκιμάστε ξανά.';
        }
      });
  }
}
