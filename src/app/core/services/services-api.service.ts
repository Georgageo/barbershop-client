import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ServiceItem {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class ServicesApiService {
  constructor(private http: HttpClient) {}

  /** Get all services; optional filter to active only (default true for client). */
  getList(activeOnly = true): Observable<ServiceItem[]> {
    return this.http.get<ServiceItem[]>(`${environment.apiUrl}/services`, {
      params: activeOnly ? { activeOnly: 'true' } : {},
    });
  }
}
