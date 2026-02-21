import { Component } from '@angular/core';
import { NgFor } from '@angular/common';

interface AdminWidget {
  title: string;
  value: string;
  description: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [NgFor],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent {
  ownerName = 'Site Owner';

  widgets: AdminWidget[] = [
    {
      title: 'Active Users',
      value: '23',
      description: 'Users currently active in the system'
    },
    {
      title: 'Open Tickets',
      value: '5',
      description: 'Support tickets waiting for response'
    },
    {
      title: 'Last Backup',
      value: 'Today 03:15',
      description: 'Latest automated backup status'
    }
  ];
}
