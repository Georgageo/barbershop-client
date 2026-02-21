import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface BarberUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  image?: string | null;
}

export interface BarberServiceRef {
  serviceId: string;
  service: { id: string; name: string; durationMinutes: number; priceCents: number };
}

export interface BarberItem {
  id: string;
  userId: string;
  user: BarberUser;
  barberServices?: BarberServiceRef[];
}

@Injectable({ providedIn: 'root' })
export class BarbersApiService {
  constructor(private http: HttpClient) {}

  /** List barbers; optional filters: availableOnly, serviceId (barbers that offer this service). */
  getList(availableOnly = true, serviceId?: string): Observable<BarberItem[]> {
    const params: Record<string, string> = {};
    if (availableOnly) params['availableOnly'] = 'true';
    if (serviceId) params['serviceId'] = serviceId;
    return this.http.get<BarberItem[]>(`${environment.apiUrl}/barbers`, { params });
  }

  getOne(id: string): Observable<BarberItem> {
    return this.http.get<BarberItem>(`${environment.apiUrl}/barbers/${id}`);
  }

  /** Full URL for barber profile image (image is e.g. "profiles/userId-timestamp.jpg"). */
  barberImageUrl(image: string | null | undefined): string | null {
    if (!image) return null;
    return `${environment.apiUrl}/uploads/${image}`;
  }
}
