import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type OpeningHoursByDay = Record<
  string,
  { openAtMinutes: number; closeAtMinutes: number; sortOrder: number }[]
>;

export interface AvailabilityResponse {
  barber: {
    id: string;
    isAvailable: boolean;
    services: { id: string; name: string; durationMinutes: number; priceCents: number }[];
  };
  bookedSlots: { startAt: string; endAt: string }[];
  openingHours?: OpeningHoursByDay;
}

export interface CreateAppointmentDto {
  barberId: string;
  shopId: string;
  serviceId: string;
  startAt: string; // ISO date string
  notes?: string;
}

export interface AppointmentCreated {
  id: string;
  barberId: string;
  serviceId: string;
  status: string;
  startAt: string;
  endAt: string;
  notes: string | null;
  barber: { user: { firstName: string; lastName: string; image?: string | null } };
  service: { name: string; durationMinutes: number; priceCents: number };
}

export interface MyAppointmentItem {
  id: string;
  status: string;
  startAt: string;
  endAt: string;
  notes: string | null;
  barber: { user: { firstName: string; lastName: string; image?: string | null } };
  shop: { id: string; name: string };
  service: { name: string; durationMinutes: number; priceCents: number };
}

@Injectable({ providedIn: 'root' })
export class AppointmentsApiService {
  constructor(private http: HttpClient) {}

  getAvailability(barberId: string, shopId: string, from: string, to: string): Observable<AvailabilityResponse> {
    return this.http.get<AvailabilityResponse>(
      `${environment.apiUrl}/appointments/availability/${barberId}`,
      { params: { shopId, from, to } }
    );
  }

  getMyAppointments(): Observable<MyAppointmentItem[]> {
    return this.http.get<MyAppointmentItem[]>(`${environment.apiUrl}/appointments`);
  }

  create(dto: CreateAppointmentDto): Observable<AppointmentCreated> {
    return this.http.post<AppointmentCreated>(`${environment.apiUrl}/appointments`, dto);
  }
}
