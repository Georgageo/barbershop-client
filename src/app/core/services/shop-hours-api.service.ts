import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type OpeningHoursByDay = Record<
  string,
  { openAtMinutes: number; closeAtMinutes: number; sortOrder: number }[]
>;

@Injectable({ providedIn: 'root' })
export class ShopHoursApiService {
  constructor(private http: HttpClient) {}

  /** Get opening hours for a shop. Pass shopId from ShopsApiService.getList(). */
  getHours(shopId: string): Observable<OpeningHoursByDay> {
    return this.http.get<OpeningHoursByDay>(`${environment.apiUrl}/shops/${shopId}/hours`);
  }
}
