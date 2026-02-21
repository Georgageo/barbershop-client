import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './core/components/header/header.component';
import { FooterComponent } from './core/components/footer/footer.compoent';
import { ThemeService } from './shared/services/theme.service';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'Company Portal';

  constructor(
    private themeService: ThemeService,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    if (this.auth.getToken()) {
      this.auth.loadCurrentUser().subscribe();
    }
  }
}
