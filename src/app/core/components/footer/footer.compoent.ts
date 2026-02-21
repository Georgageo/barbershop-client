import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.compoent.html',
  styleUrls: ['./footer.compoent.css']
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
}
