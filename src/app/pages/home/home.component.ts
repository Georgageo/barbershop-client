import { Component, OnInit } from '@angular/core';
import { NgFor } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, catchError, of, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ServicesApiService, ServiceItem } from '../../core/services/services-api.service';
import { BarbersApiService, BarberItem } from '../../core/services/barbers-api.service';
import {
  AppointmentsApiService,
  AvailabilityResponse,
  CreateAppointmentDto,
  MyAppointmentItem,
  OpeningHoursByDay,
} from '../../core/services/appointments-api.service';
import { ShopHoursApiService } from '../../core/services/shop-hours-api.service';
import { ShopsApiService } from '../../core/services/shops-api.service';

interface ImagesManifest {
  images: string[];
}

interface DaySlot {
  label: string;
  value: string;
}

interface Product {
  id: number;
  name: string;
  description: string;
  price?: number;
  image?: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [NgFor, CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
})
export class HomeComponent implements OnInit {
  haircutImages: string[] = [];
  selectedDay: string = '';
  selectedTime: string = '';
  selectedService: string = '';
  selectedBarber: string = '';
  bookingNotes: string = '';

  availableDays: DaySlot[] = [];
  products: Product[] = [];
  services: ServiceItem[] = [];
  barbers: BarberItem[] = [];

  servicesLoading = false;
  servicesError: string | null = null;
  barbersLoading = false;
  barbersError: string | null = null;
  availabilityLoading = false;
  availabilityError: string | null = null;
  submitLoading = false;
  submitError: string | null = null;
  bookingSuccess: string | null = null;

  availability: AvailabilityResponse | null = null;

  /** From API (GET /shops/:id/hours). Used for slots and contact text. Fallback if null. */
  openingHoursByDay: OpeningHoursByDay | null = null;

  /** First shop id (for single-shop setup). Used for availability and create. */
  shopId: string = '';

  /** My appointments (when logged in). */
  myAppointments: MyAppointmentItem[] = [];
  myAppointmentsLoading = false;
  myAppointmentsError: string | null = null;

  constructor(
    private http: HttpClient,
    public auth: AuthService,
    private servicesApi: ServicesApiService,
    private barbersApi: BarbersApiService,
    private appointmentsApi: AppointmentsApiService,
    private shopHoursApi: ShopHoursApiService,
    private shopsApi: ShopsApiService,
  ) {
    this.initializeAvailableDays();
  }

  get loggedInUserName(): string {
    const u = this.auth.currentUser();
    if (!u) return '';
    return `${u.firstName || ''} ${u.lastName || ''}`.trim();
  }

  async ngOnInit(): Promise<void> {
    this.haircutImages = await firstValueFrom(this.loadHaircutImages());
    this.loadProducts();
    this.loadServices();
    this.shopsApi.getList().subscribe({
      next: (shops: { id: string; name: string }[]) => {
        if (shops.length > 0) {
          this.shopId = shops[0].id;
          this.shopHoursApi.getHours(this.shopId).subscribe({
            next: (hours) => (this.openingHoursByDay = hours),
            error: () => (this.openingHoursByDay = null),
          });
          if (this.selectedBarber && this.selectedService) this.onBarberChange();
        }
        if (this.auth.isLoggedIn()) this.loadMyAppointments();
      },
      error: () => {},
    });
  }

  loadServices(): void {
    this.servicesLoading = true;
    this.servicesError = null;
    this.servicesApi.getList(true).subscribe({
      next: (list) => {
        this.services = list;
        this.servicesLoading = false;
      },
      error: (err) => {
        this.servicesError = err.error?.message ?? 'Σφάλμα φόρτωσης υπηρεσιών.';
        this.servicesLoading = false;
      },
    });
  }

  onServiceChange(): void {
    this.selectedBarber = '';
    this.selectedDay = this.availableDays[0]?.value ?? '';
    this.selectedTime = '';
    this.availability = null;
    this.availabilityError = null;
    this.barbers = [];
    this.barbersError = null;
    if (!this.selectedService) return;
    this.barbersLoading = true;
    this.barbersApi.getList(true, this.selectedService).subscribe({
      next: (list) => {
        this.barbers = list;
        this.barbersLoading = false;
        if (list.length > 0 && !this.selectedBarber) {
          this.selectedBarber = list[0].id;
          this.onBarberChange();
        }
      },
      error: (err) => {
        this.barbersError = err.error?.message ?? 'Σφάλμα φόρτωσης κουρεών.';
        this.barbersLoading = false;
      },
    });
  }

  onBarberChange(): void {
    this.selectedTime = '';
    this.availability = null;
    this.availabilityError = null;
    if (!this.selectedBarber || !this.selectedService || !this.shopId) return;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from);
    to.setDate(to.getDate() + 14);
    this.availabilityLoading = true;
    this.appointmentsApi
      .getAvailability(
        this.selectedBarber,
        this.shopId,
        from.toISOString(),
        to.toISOString(),
      )
      .subscribe({
        next: (data) => {
          this.availability = data;
          this.availabilityLoading = false;
          this.updateTimeSelectionAfterAvailability();
        },
        error: (err) => {
          this.availabilityError = err.error?.message ?? 'Σφάλμα φόρτωσης διαθεσιμότητας.';
          this.availabilityLoading = false;
        },
      });
  }

  private updateTimeSelectionAfterAvailability(): void {
    const slots = this.getAvailableTimeSlots();
    if (slots.length > 0 && !slots.includes(this.selectedTime)) {
      this.selectedTime = slots[0];
    } else if (slots.length === 0) {
      this.selectedTime = '';
    }
  }

  onDayChange(): void {
    const slots = this.getAvailableTimeSlots();
    this.selectedTime = slots.length > 0 ? slots[0] : '';
  }

  loadProducts(): void {
    // TODO: Replace with your actual backend API endpoint
    // Example: this.http.get<Product[]>('http://your-api.com/api/products')
    //   .subscribe({
    //     next: (products) => this.products = products,
    //     error: (error) => console.error('Error loading products:', error)
    //   });
    
    // Dummy products for demonstration
    this.products = [
      {
        id: 1,
        name: 'Premium Hair Pomade',
        description: 'High-hold styling pomade for the perfect look. Water-based formula for easy washout.',
        price: 15.99,
        image: 'assets/images/products/product-1.png'
      },
      {
        id: 2,
        name: 'Beard Oil Collection',
        description: 'Nourishing beard oil with natural ingredients. Keeps your beard soft and healthy.',
        price: 20.99,
        image: 'assets/images/products/product-2.png'
      },
      {
        id: 3,
        name: 'Professional Hair Clippers',
        description: 'Professional-grade clippers for precise cuts. Durable and reliable for home use.',
        price: 15.99,
        image: 'assets/images/products/product-3.png'
      },
      {
        id: 4,
        name: 'Straight Razor Set',
        description: 'Classic straight razor with leather strop. Perfect for traditional shaving experience.',
        price: 10.99,
        image: 'assets/images/products/product-4.png'
      },
      {
        id: 5,
        name: 'Beard Balm',
        description: 'Conditioning beard balm for styling and moisturizing. All-day hold with natural shine.',
        price: 15.99,
        image: 'assets/images/products/product-5.png'
      },
      {
        id: 6,
        name: 'Shaving Brush Set',
        description: 'Premium badger hair shaving brush with stand. Creates rich, luxurious lather.',
        price: 10.99,
        image: 'assets/images/products/product-6.png'
      },
    ];
  }

  private initializeAvailableDays(): void {
    const today = new Date();
    const days: DaySlot[] = [];
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dayOfWeek = date.getDay();
      const dayName = this.getDayName(dayOfWeek);
      const dateStr = date.toISOString().split('T')[0];
      const displayDate = this.formatDate(date);
      days.push({
        label: `${dayName}, ${displayDate}`,
        value: dateStr,
      });
    }
    this.availableDays = days;
    if (days.length > 0) this.selectedDay = days[0].value;
  }

  private getDayName(dayOfWeek: number): string {
    const days = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
    return days[dayOfWeek];
  }

  private formatDate(date: Date): string {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    return `${day}/${month}`;
  }

  /** Build candidate time slots for one range (open/close in minutes). End exclusive; last slot leaves room for duration. */
  private buildCandidateSlotsFromMinutes(
    openAtMinutes: number,
    closeAtMinutes: number,
    durationMinutes: number,
  ): string[] {
    const slots: string[] = [];
    const endMinutes = closeAtMinutes - durationMinutes;
    for (let m = openAtMinutes; m <= endMinutes; m += 30) {
      const h = Math.floor(m / 60);
      const min = m % 60;
      slots.push(`${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`);
    }
    return slots;
  }

  /** Available time slots for selected day: from opening hours (API), minus booked slots, respecting service duration. */
  getAvailableTimeSlots(): string[] {
    if (!this.availability?.bookedSlots || !this.selectedDay || !this.selectedService) return [];
    const service = this.services.find((s) => s.id === this.selectedService);
    if (!service) return [];
    const date = new Date(this.selectedDay + 'T00:00:00');
    const dayOfWeek = date.getDay();
    const hoursSource = this.availability.openingHours ?? this.openingHoursByDay;
    let candidates: string[] = [];
    if (hoursSource?.[String(dayOfWeek)]?.length) {
      for (const range of hoursSource[String(dayOfWeek)]) {
        candidates = candidates.concat(
          this.buildCandidateSlotsFromMinutes(
            range.openAtMinutes,
            range.closeAtMinutes,
            service.durationMinutes,
          ),
        );
      }
      candidates.sort();
    } else {
      const fallback = dayOfWeek === 0 ? { start: 10, end: 17 } : { start: 9, end: 19 };
      candidates = this.buildCandidateSlotsFromMinutes(
        fallback.start * 60,
        fallback.end * 60,
        service.durationMinutes,
      );
    }
    const dayStart = new Date(this.selectedDay + 'T00:00:00').getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const bookedForDay = this.availability.bookedSlots.filter((s) => {
      const t = new Date(s.startAt).getTime();
      return t >= dayStart && t < dayEnd;
    });
    return candidates.filter((timeStr) => {
      const [h, min] = timeStr.split(':').map(Number);
      const slotStart = new Date(this.selectedDay);
      slotStart.setHours(h, min, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + service.durationMinutes * 60 * 1000);
      const slotStartT = slotStart.getTime();
      const slotEndT = slotEnd.getTime();
      const overlaps = bookedForDay.some((b) => {
        const bStart = new Date(b.startAt).getTime();
        const bEnd = new Date(b.endAt).getTime();
        return slotStartT < bEnd && slotEndT > bStart;
      });
      return !overlaps;
    });
  }

  /** Formatted opening hours string for contact section. */
  get openingHoursFormatted(): string {
    if (!this.openingHoursByDay) {
      return 'Δευτέρα - Σάββατο 9:00 - 19:00, Κυριακή 10:00 - 17:00';
    }
    const dayNames = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
    const parts: string[] = [];
    for (let d = 0; d <= 6; d++) {
      const ranges = this.openingHoursByDay[String(d)];
      if (!ranges?.length) {
        parts.push(`${dayNames[d]}: Κλειστά`);
        continue;
      }
      const str = ranges
        .map((r) => {
          const open = `${Math.floor(r.openAtMinutes / 60)}:${(r.openAtMinutes % 60).toString().padStart(2, '0')}`;
          const close = `${Math.floor(r.closeAtMinutes / 60)}:${(r.closeAtMinutes % 60).toString().padStart(2, '0')}`;
          return `${open} - ${close}`;
        })
        .join(', ');
      parts.push(`${dayNames[d]}: ${str}`);
    }
    return parts.join(' | ');
  }

  loadMyAppointments(): void {
    if (!this.auth.isLoggedIn()) return;
    this.myAppointmentsLoading = true;
    this.myAppointmentsError = null;
    this.appointmentsApi.getMyAppointments().subscribe({
      next: (list) => {
        this.myAppointments = list;
        this.myAppointmentsLoading = false;
      },
      error: (err) => {
        this.myAppointmentsError = err.error?.message ?? 'Σφάλμα φόρτωσης κρατήσεων';
        this.myAppointmentsLoading = false;
      },
    });
  }

  barberImageUrl(barber: BarberItem): string | null {
    return this.barbersApi.barberImageUrl(barber.user?.image);
  }

  appointmentBarberImageUrl(app: MyAppointmentItem): string | null {
    if (!app?.barber?.user?.image) return null;
    return this.barbersApi.barberImageUrl(app.barber.user.image);
  }

  formatAppointmentDate(iso: string): string {
    return new Date(iso).toLocaleString('el-GR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PENDING: 'Σε αναμονή',
      CONFIRMED: 'Επιβεβαιωμένη',
      IN_PROGRESS: 'Σε εξέλιξη',
      COMPLETED: 'Ολοκληρωμένη',
      CANCELLED: 'Ακυρωμένη',
      NO_SHOW: 'Απόντα',
    };
    return labels[status] ?? status;
  }

  onSubmitBooking(): void {
    this.submitError = null;
    this.bookingSuccess = null;
    if (!this.shopId || !this.selectedService || !this.selectedBarber || !this.selectedDay || !this.selectedTime) {
      this.submitError = 'Επιλέξτε υπηρεσία, κουρέα, ημερομηνία και ώρα.';
      return;
    }
    const [h, min] = this.selectedTime.split(':').map(Number);
    const startAt = new Date(this.selectedDay);
    startAt.setHours(h, min, 0, 0);
    const dto: CreateAppointmentDto = {
      barberId: this.selectedBarber,
      shopId: this.shopId,
      serviceId: this.selectedService,
      startAt: startAt.toISOString(),
      notes: this.bookingNotes?.trim() || undefined,
    };
    this.submitLoading = true;
    this.appointmentsApi.create(dto).subscribe({
      next: (app) => {
        this.submitLoading = false;
        this.bookingSuccess = `Η κράτηση ολοκληρώθηκε. ${app.service.name} με ${app.barber.user.firstName} ${app.barber.user.lastName} στις ${new Date(app.startAt).toLocaleString('el-GR')}.`;
        this.bookingNotes = '';
        this.onBarberChange();
        this.loadMyAppointments();
      },
      error: (err) => {
        this.submitError = err.error?.message ?? 'Σφάλμα κατά την κράτηση.';
        this.submitLoading = false;
      },
    });
  }

  private loadHaircutImages() {
    return this.http.get<ImagesManifest>('assets/images/haircuts/images.json').pipe(
      map((data) => {
        console.log(data.images);
        return data.images.map(
          image => `assets/images/haircuts/${image}`
        );
      }),
      catchError((error) => {
        console.error('Error loading images manifest:', error);
        // Fallback to default images if manifest fails
        return of([
          'assets/images/haircuts/image-6.png',
          'assets/images/haircuts/image-2.png'
        ]);
      })
    );
  }
}
