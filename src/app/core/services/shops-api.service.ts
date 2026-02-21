import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ShopItem {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
}

@Injectable({ providedIn: 'root' })
export class ShopsApiService {
  constructor(private http: HttpClient) {}

  getList(): Observable<ShopItem[]> {
    return this.http.get<ShopItem[]>(`${environment.apiUrl}/shops`);
  }

  getOne(id: string): Observable<ShopItem> {
    return this.http.get<ShopItem>(`${environment.apiUrl}/shops/${id}`);
  }
}
