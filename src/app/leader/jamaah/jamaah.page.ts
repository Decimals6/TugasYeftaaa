import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LeaderService, JamaahDetailResponse, Activity } from '../../services/leader';

@Component({
  selector: 'app-jamaah',
  templateUrl: './jamaah.page.html',
  styleUrls: ['./jamaah.page.scss'],
  standalone: false
})
export class JamaahPage implements OnInit {
  userId!: number;
  data: JamaahDetailResponse | null = null;
  loading: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private leaderService: LeaderService
  ) {}

  ngOnInit() {
    this.userId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadDetail();
  }

  loadDetail() {
    this.loading = true;
    this.leaderService.getJamaahDetail(this.userId).subscribe(
      res => {
        if (res.status === 'success') {
          this.data = res.data;
        }
        this.loading = false;
      },
      () => {
        this.loading = false;
      }
    );
  }

  get activeActivities(): Activity[] {
    return (this.data?.activities || []).filter(a => a.status === 'proses');
  }

  get completedCount(): number {
    return (this.data?.activities || []).filter(a => a.status === 'selesai').length;
  }

  get totalCount(): number {
    return (this.data?.activities || []).length;
  }

  get progressPercent(): number {
    return this.totalCount > 0 ? Math.round((this.completedCount / this.totalCount) * 100) : 0;
  }

  get isHaji(): boolean {
    return (this.data?.user?.ibadah_type || 'haji') === 'haji';
  }

  formatOpenDays(act: Activity): string {
    if (!act.open_days || act.open_days.length === 0) return '';
    if (act.open_days.length === 1) {
      return `${act.open_days[0]} Dzulhijjah`;
    }
    return `${act.open_days.join(', ')} Dzulhijjah`;
  }

  getActionLabel(act: Activity): string {
    const name = (act.name || '').toLowerCase();
    const isRoute = (act.total_routes || 0) >= 2;

    if (name.includes('tawaf')) {
      return isRoute
        ? 'Sedang melaksanakan Tawaf (mengelilingi Ka\'bah 7 putaran)'
        : 'Sedang berada di area Tawaf Masjidil Haram';
    }
    if (name.includes('sai') || name.includes('sa\'i')) {
      return isRoute
        ? 'Sedang melaksanakan Sa\'i (berjalan bolak-balik Shafa - Marwah 7 kali)'
        : 'Sedang berada di lintasan Shafa - Marwah';
    }
    if (name.includes('jumrah')) {
      return 'Sedang melontar Jumrah (7 batu kerikil) di Mina';
    }
    if (name.includes('wukuf') || name.includes('arafah')) {
      return 'Sedang melaksanakan Wukuf & doa di Padang Arafah';
    }
    if (name.includes('muzdalifah')) {
      return 'Sedang Mabit (bermalam & mengumpulkan kerikil) di Muzdalifah';
    }
    if (name.includes('ihram') || name.includes('miqat')) {
      return 'Sedang berihram & membaca niat di titik Miqat';
    }
    if (name.includes('tahallul')) {
      return 'Sedang melaksanakan Tahallul (mencukur/memendekkan rambut)';
    }
    if (name.includes('salat') || name.includes('sholat')) {
      return 'Sedang melaksanakan Salat Sunnah di Masjidil Haram';
    }
    return isRoute
      ? `Sedang menempuh rute ibadah di ${act.location_name || act.name}`
      : `Sedang berada di pos ibadah ${act.location_name || act.name}`;
  }

  openOnMap() {
    if (this.userId) {
      this.router.navigate(['/leader/maps', this.userId]);
    }
  }
}
