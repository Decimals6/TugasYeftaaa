import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../auth.service';
import { TempatserviceService } from '../../tempatservice.service';

@Component({
  selector: 'app-location',
  templateUrl: './location.page.html',
  styleUrls: ['./location.page.scss'],
  standalone: false,
})
export class LocationPage {
  activities: any[] = [];
  locationId: number = 0;
  locationTitle: string = 'Lokasi Umrah';
  locationDesc: string = 'Rangkaian tahapan ibadah umrah pada lokasi ini.';
  isLoading: boolean = false;
  currentUser: any = null;
  statusMap: Record<number, 'belum' | 'proses' | 'selesai'> = {};

  constructor(
    private tempatService: TempatserviceService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) { }

  async ionViewWillEnter() {
    this.loadUserData();
    this.route.params.subscribe(async params => {
      this.locationId = +(params['id'] || params['index'] || 0);
      await this.loadLocationData();
    });
  }

  loadUserData() {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      const raw = localStorage.getItem('user_session');
      if (raw) {
        this.currentUser = JSON.parse(raw);
      }
    }
  }

  async loadLocationData() {
    this.isLoading = true;
    try {
      const data = await this.tempatService.initData('umrah');
      const target = data.find((loc: any) => Number(loc.id) === this.locationId);

      if (target) {
        this.locationTitle = target.name || target.nama || 'Lokasi Umrah';
        this.locationDesc = target.description || target.keterangan || 'Rangkaian tahapan ibadah umrah pada lokasi ini.';
        this.activities = Array.isArray(target.list) ? target.list : [];
        await this.loadActivitiesStatus();
      } else {
        this.activities = [];
      }
    } catch (error) {
      console.error('Gagal load detail lokasi umrah:', error);
      this.activities = [];
    } finally {
      this.isLoading = false;
    }
  }

  async loadActivitiesStatus() {
    const userId = this.currentUser?.id;
    if (!userId || this.activities.length === 0) return;

    await Promise.all(
      this.activities.map(async (act: any) => {
        try {
          const res = await firstValueFrom(
            this.tempatService.getUserActivityStatus(userId, act.id)
          );
          if (res?.status === 'success' && res.activity_status) {
            this.statusMap[act.id] = res.activity_status;
          }
        } catch {
          this.statusMap[act.id] = 'belum';
        }
      })
    );
  }

  hasRoutes(act: any): boolean {
    if (!act || typeof act !== 'object') return false;
    return Object.keys(act).some(key => /^rute\d+$/i.test(key) && act[key] != null);
  }

  getStatusLabel(actId: number): string {
    const st = this.statusMap[actId] || 'belum';
    if (st === 'selesai') return 'Selesai';
    if (st === 'proses') return 'Berjalan';
    return 'Belum';
  }

  getStatusClass(actId: number): string {
    return this.statusMap[actId] || 'belum';
  }

  goToActivity(activityId: number) {
    this.router.navigate(['/umroh/activity', this.locationId, activityId]);
  }
}
