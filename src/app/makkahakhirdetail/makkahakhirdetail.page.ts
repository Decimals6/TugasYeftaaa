import { Component, OnInit } from '@angular/core';
import * as L from 'leaflet';
import { interval, Subscription, firstValueFrom } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { TempatserviceService } from '../tempatservice.service';
import { AlertController, NavController } from '@ionic/angular';
import { AuthService } from '../auth.service';

interface RuteTitik {
  sequence: number;
  lat: number;
  lon: number;
}

@Component({
  selector: 'app-makkahakhirdetail',
  templateUrl: './makkahakhirdetail.page.html',
  styleUrls: ['./makkahakhirdetail.page.scss'],
  standalone: false,
})
export class MakkahakhirdetailPage implements OnInit {
  lat: number = 0;
  lon: number = 0;
  map: any;
  markerLokasi: any;
  markerUser: any;
  routeMarkers: L.Marker[] = [];
  timerSubscription: Subscription | undefined;
  isInit = false;
  count = 0;
  putaran = 0;
  isSimulating = false;

  id1: number = 0;
  id2: number = 0;
  tempat: any = {};
  ruteList: RuteTitik[] = [];
  currentUser: any = null;
  activityStatus: 'belum' | 'proses' | 'selesai' = 'belum';
  isCheckingStatus = true;
  isStarting = false;
  isCompleting = false;

  urutanKunjungan: number[] = [];
  jalurPolyline: any = null;

  constructor(
    private alertCtrl: AlertController,
    private route: ActivatedRoute,
    private router: Router,
    private navCtrl: NavController,
    private tempatService: TempatserviceService,
    private authService: AuthService
  ) { }

  get isRouteMode(): boolean {
    return this.ruteList.length >= 2;
  }

  get backHref(): string {
    return this.id1 ? `/makkahakhir/${this.id1}` : '/home';
  }

  async ngOnInit() {
    this.loadUserData();

    this.route.params.subscribe(async params => {
      this.id1 = +params['index1'];
      this.id2 = +params['index2'];

      // Ambil data lokasi & rute aktif
      const data = await this.tempatService.initData('haji');
      const targetLocation = data.find((t: any) => Number(t.id) === this.id1);
      this.tempat = targetLocation?.list?.find((item: any) => Number(item.id) === this.id2) || {};

      this.ruteList = this.extractSortedRoutes(this.tempat);

      await this.checkInitialActivityStatus();
      this.getCoordinates();
    });
  }

  /**
   * Ekstrak seluruh key rute1, rute2, ..., ruteN secara dinamis dan urutkan berdasarkan sequence.
   */
  extractSortedRoutes(tempatObj: any): RuteTitik[] {
    if (!tempatObj || typeof tempatObj !== 'object') return [];

    const extracted: RuteTitik[] = [];
    for (const key of Object.keys(tempatObj)) {
      const match = /^rute(\d+)$/i.exec(key);
      if (match && tempatObj[key] && tempatObj[key].lat != null && tempatObj[key].lon != null) {
        extracted.push({
          sequence: Number(match[1]),
          lat: Number(tempatObj[key].lat),
          lon: Number(tempatObj[key].lon),
        });
      }
    }

    return extracted.sort((a, b) => a.sequence - b.sequence);
  }

  async checkInitialActivityStatus() {
    const userId = this.currentUser?.id;
    const activityId = this.tempat?.id;
    if (!userId || activityId === undefined) {
      this.isCheckingStatus = false;
      return;
    }
    try {
      const res = await firstValueFrom(
        this.tempatService.getUserActivityStatus(userId, activityId)
      );
      if (res?.status === 'success' && res.activity_status) {
        this.activityStatus = res.activity_status;
      }
    } catch (err) {
      console.error('Gagal mengecek status aktivitas rute:', err);
    } finally {
      this.isCheckingStatus = false;
    }
  }

  async mulaiAktivitas() {
    const userId = this.currentUser?.id;
    const activityId = this.tempat?.id;
    this.isStarting = true;

    if (userId && activityId !== undefined) {
      try {
        await firstValueFrom(
          this.tempatService.completeUserActivity(
            userId,
            activityId,
            'proses',
            this.lat || undefined,
            this.lon || undefined
          )
        );
      } catch (err) {
        console.error('Gagal memulai aktivitas rute ke server:', err);
      }
    }

    this.activityStatus = 'proses';
    this.isStarting = false;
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

  getCoordinates() {
    // Jangan timpa koordinat simulasi dengan GPS asli saat mode simulasi dipakai
    if (this.isSimulating) return;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (this.isSimulating) return;
          this.lat = position.coords.latitude;
          this.lon = position.coords.longitude;
          if (!this.isInit) {
            this.initializeMap();
            this.isInit = true;
            this.startTimer();
          } else {
            this.moving();
          }
        },
        (error) => {
          console.error('Error getting location', error);
          if (!this.isInit && this.tempat?.lat) {
            this.lat = this.tempat.lat;
            this.lon = this.tempat.lon;
            this.initializeMap();
            this.isInit = true;
            this.startTimer();
          }
        }
      );
    }
  }

  initializeMap() {
    if (this.map) {
      this.map.remove();
    }

    const defaultLat = this.tempat.lat || this.lat || 21.3891;
    const defaultLon = this.tempat.lon || this.lon || 39.8579;

    this.map = L.map('map', { zoomControl: false }).setView([defaultLat, defaultLon], 17);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    const markerIcon = L.icon({
      iconUrl: 'https://cdn4.iconfinder.com/data/icons/small-n-flat/24/map-marker-512.png',
      iconSize: [42, 42],
      iconAnchor: [21, 42],
    });

    const markerIconCenter = L.icon({
      iconUrl: 'https://cdn1.iconfinder.com/data/icons/social-messaging-ui-color/254000/66-512.png',
      iconSize: [36, 36],
      iconAnchor: [18, 36],
    });

    const markerIconCorner = L.icon({
      iconUrl: 'https://static.thenounproject.com/png/335079-200.png',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    // Marker User & Marker Pusat Lokasi
    this.markerUser = L.marker([this.lat, this.lon], { icon: markerIcon }).addTo(this.map);
    if (this.tempat.lat && this.tempat.lon) {
      this.markerLokasi = L.marker([this.tempat.lat, this.tempat.lon], { icon: markerIconCenter }).addTo(this.map);
    }

    // Render semua titik rute secara dinamis (2 titik, 4 titik, dst.)
    this.routeMarkers = [];
    if (this.isRouteMode) {
      for (const r of this.ruteList) {
        const m = L.marker([r.lat, r.lon], { icon: markerIconCorner })
          .bindTooltip(`Titik ${r.sequence}`, { direction: 'top' })
          .addTo(this.map);
        this.routeMarkers.push(m);
      }
    }
  }

  startTimer() {
    this.timerSubscription = interval(1500).subscribe(() => {
      this.getCoordinates();
      this.count += 1;
      this.checkRuteTerdekat();
    });
  }

  checkRuteTerdekat() {
    if (this.activityStatus === 'belum' || this.isCompleting) return;

    const toleransi = 0.0003; // Radius toleransi presisi GPS (~33m)

    // Fallback mode Single Pin jika aktivitas belum memiliki >= 2 titik rute
    if (!this.isRouteMode) {
      if (!this.tempat?.lat || !this.tempat?.lon) return;
      const dekatLat = Math.abs(this.lat - this.tempat.lat) <= toleransi;
      const dekatLon = Math.abs(this.lon - this.tempat.lon) <= toleransi;
      if (dekatLat && dekatLon) {
        this.selesaiRute();
      }
      return;
    }

    // Pilih 1 titik terdekat di dalam radius toleransi agar tidak overlap saat titik berdekatan
    let titikTerdekat: RuteTitik | null = null;
    let jarakMin = Infinity;

    for (const rute of this.ruteList) {
      const dLat = Math.abs(this.lat - rute.lat);
      const dLon = Math.abs(this.lon - rute.lon);
      if (dLat <= toleransi && dLon <= toleransi) {
        const jarak = Math.hypot(dLat, dLon);
        if (jarak < jarakMin) {
          jarakMin = jarak;
          titikTerdekat = rute;
        }
      }
    }

    if (!titikTerdekat) return;

    const nomorRute = titikTerdekat.sequence;
    const firstSeq = this.ruteList[0].sequence;
    const lastVisited = this.urutanKunjungan[this.urutanKunjungan.length - 1];

    if (lastVisited === nomorRute) return;

    // Pastikan perjalanan selalu dimulai dari titik awal (sequence pertama)
    if (this.urutanKunjungan.length === 0) {
      if (nomorRute === firstSeq) {
        this.urutanKunjungan.push(nomorRute);
        this.gambarJalur();
      }
      return;
    }

    // Cek apakah semua titik rute sudah pernah dilewati dalam siklus ini dan sekarang kembali ke titik awal
    const allSequences = this.ruteList.map(r => r.sequence);
    const visitedAllPoints = allSequences.every(seq => this.urutanKunjungan.includes(seq));

    if (nomorRute === firstSeq && visitedAllPoints) {
      this.putaran += 1;
      // Titik awal menjadi start untuk putaran berikutnya
      this.urutanKunjungan = [firstSeq];
      this.gambarJalur();

      if (this.putaran >= 7) {
        this.selesaiRute();
      }
      return;
    }

    this.urutanKunjungan.push(nomorRute);
    this.gambarJalur();
  }

  gambarJalur() {
    if (!this.map) return;
    if (this.jalurPolyline) {
      this.map.removeLayer(this.jalurPolyline);
      this.jalurPolyline = null;
    }

    const jalur: [number, number][] = this.urutanKunjungan
      .map(seq => this.ruteList.find(r => r.sequence === seq))
      .filter((r): r is RuteTitik => !!r)
      .map(r => [r.lat, r.lon]);

    if (jalur.length > 0) {
      this.jalurPolyline = L.polyline(jalur, {
        color: '#0b4635',
        weight: 4,
        opacity: 0.8,
      }).addTo(this.map);
    }
  }

  getNextTarget(): number {
    if (this.ruteList.length === 0) return 1;

    const firstSeq = this.ruteList[0].sequence;
    if (this.urutanKunjungan.length === 0) {
      return firstSeq;
    }

    // Cari titik pertama dalam urutan sequence yang belum dikunjungi pada putaran berjalan
    const unvisited = this.ruteList.find(r => !this.urutanKunjungan.includes(r.sequence));
    if (unvisited) {
      return unvisited.sequence;
    }

    // Jika semua titik sudah dikunjungi, target berikutnya adalah kembali ke titik awal
    return firstSeq;
  }

  moving() {
    if (this.markerUser) {
      this.markerUser.setLatLng([this.lat, this.lon]);
    }
  }

  // Simulasi untuk mode Single Pin jika aktivitas hanya punya 1 titik lokasi
  simulasiTiba() {
    if (this.tempat?.lat && this.tempat?.lon) {
      this.isSimulating = true;
      this.lat = this.tempat.lat;
      this.lon = this.tempat.lon;
      this.moving();
      this.selesaiRute();
    }
  }

  // Bypass step rute dinamis mengikuti titik berikutnya
  jalan() {
    if (this.ruteList.length === 0) return;

    this.isSimulating = true;
    const targetSeq = this.getNextTarget();
    const targetRute = this.ruteList.find(r => r.sequence === targetSeq) || this.ruteList[0];

    this.lat = targetRute.lat;
    this.lon = targetRute.lon;
    this.moving();
    this.checkRuteTerdekat();
  }

  async konfirmasiReset() {
    const alert = await this.alertCtrl.create({
      header: 'Reset Putaran',
      message: 'Apakah Anda yakin ingin mengulang putaran dari awal?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Ya, Reset',
          role: 'destructive',
          handler: () => {
            this.putaran = 0;
            this.urutanKunjungan = [];
            this.isSimulating = false;
            this.gambarJalur();
          },
        },
      ],
    });
    await alert.present();
  }

  async selesaiRute() {
    if (this.isCompleting) return;
    this.isCompleting = true;

    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }

    // 1. Kirim update ke database server jika ada akun user login
    if (this.currentUser?.id && this.tempat?.id !== undefined) {
      try {
        await firstValueFrom(
          this.tempatService.completeUserActivity(
            this.currentUser.id,
            this.tempat.id,
            'selesai',
            this.lat,
            this.lon
          )
        );
        console.log('Status ibadah berhasil disimpan ke database');
      } catch (err) {
        console.error('Gagal mencatat riwayat ke server:', err);
      }
    }

    // 2. Beri pesan sukses dan arahkan kembali
    const alert = await this.alertCtrl.create({
      header: 'Alhamdulillah!',
      subHeader: this.tempat.nama || this.tempat.name,
      message: 'Rangkaian rute ibadah ini telah tercatat selesai.',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Kembali ke Rangkaian',
          handler: () => {
            this.navCtrl.back();
          }
        }
      ],
    });
    await alert.present();
  }

  ionViewWillLeave() {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }
  }
}
