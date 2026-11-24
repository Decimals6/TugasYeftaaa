import { Component, OnInit } from '@angular/core';
import * as L from 'leaflet';
import { interval, Subscription, firstValueFrom } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { AlertController, NavController } from '@ionic/angular';
import { AuthService } from '../../auth.service';
import { TempatserviceService } from '../../tempatservice.service';

interface RuteTitik {
  sequence: number;
  lat: number;
  lon: number;
}

@Component({
  selector: 'app-activity',
  templateUrl: './activity.page.html',
  styleUrls: ['./activity.page.scss'],
  standalone: false,
})
export class ActivityPage implements OnInit {
  lat: number = 0;
  lon: number = 0;
  map: any;
  markerLokasi: any;
  markerUser: any;
  routeMarkers: L.Marker[] = [];
  timerSubscription: Subscription | undefined;
  isInit = false;
  isSimulating = false;

  locationId: number = 0;
  activityId: number = 0;
  parentLocation: any = null;
  tempat: any = {};
  ruteList: RuteTitik[] = [];

  putaran = 0;
  urutanKunjungan: number[] = [];
  jalurPolyline: any = null;

  currentUser: any = null;
  activityStatus: 'belum' | 'proses' | 'selesai' = 'belum';
  isCheckingStatus = true;
  isStarting = false;
  showPanduanCard = true;

  constructor(
    private alertCtrl: AlertController,
    private route: ActivatedRoute,
    private navCtrl: NavController,
    private tempatService: TempatserviceService,
    private authService: AuthService
  ) { }

  get isRouteMode(): boolean {
    return this.ruteList.length >= 2;
  }

  get backHref(): string {
    if (this.parentLocation && Array.isArray(this.parentLocation.list) && this.parentLocation.list.length > 1) {
      return `/umroh/location/${this.locationId}`;
    }
    return '/umroh';
  }

  async ngOnInit() {
    this.loadUserData();

    this.route.params.subscribe(async params => {
      this.locationId = +(params['locationId'] || 0);
      this.activityId = +(params['activityId'] || params['id'] || 0);

      const data = await this.tempatService.initData('umrah');

      if (this.locationId) {
        this.parentLocation = data.find((loc: any) => Number(loc.id) === this.locationId) || null;
        this.tempat = this.parentLocation?.list?.find((act: any) => Number(act.id) === this.activityId) || {};
      } else {
        for (const loc of data) {
          const found = loc.list?.find((act: any) => Number(act.id) === this.activityId);
          if (found) {
            this.parentLocation = loc;
            this.locationId = Number(loc.id);
            this.tempat = found;
            break;
          }
        }
      }

      this.ruteList = this.extractSortedRoutes(this.tempat);

      await this.checkInitialActivityStatus();
      this.getCoordinates();
    });
  }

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
    const actId = this.tempat?.id || this.activityId;
    if (!userId || !actId) {
      this.isCheckingStatus = false;
      return;
    }
    try {
      const res = await firstValueFrom(
        this.tempatService.getUserActivityStatus(userId, actId)
      );
      if (res?.status === 'success' && res.activity_status) {
        this.activityStatus = res.activity_status;
      }
    } catch (err) {
      console.error('Gagal mengecek status aktivitas umrah:', err);
    } finally {
      this.isCheckingStatus = false;
    }
  }

  async mulaiAktivitas() {
    const userId = this.currentUser?.id;
    const actId = this.tempat?.id || this.activityId;
    this.isStarting = true;

    if (userId && actId) {
      try {
        await firstValueFrom(
          this.tempatService.completeUserActivity(
            userId,
            actId,
            'proses',
            this.lat || undefined,
            this.lon || undefined
          )
        );
      } catch (err) {
        console.error('Gagal memulai aktivitas umrah ke server:', err);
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
          console.error('Error getting location:', error);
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

    const defaultLat = this.tempat?.lat || this.lat || 21.4225;
    const defaultLon = this.tempat?.lon || this.lon || 39.8262;
    const zoomLevel = this.isRouteMode ? 17 : 16;

    this.map = L.map('map-umroh', { zoomControl: false }).setView([defaultLat, defaultLon], zoomLevel);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    const userIcon = L.icon({
      iconUrl: 'https://cdn4.iconfinder.com/data/icons/small-n-flat/24/map-marker-512.png',
      iconSize: [42, 42],
      iconAnchor: [21, 42],
    });

    const centerIcon = L.icon({
      iconUrl: 'https://cdn1.iconfinder.com/data/icons/social-messaging-ui-color/254000/66-512.png',
      iconSize: [38, 38],
      iconAnchor: [19, 38],
    });

    const cornerIcon = L.icon({
      iconUrl: 'https://static.thenounproject.com/png/335079-200.png',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    this.markerUser = L.marker([this.lat, this.lon], { icon: userIcon }).addTo(this.map);

    if (this.tempat?.lat && this.tempat?.lon) {
      this.markerLokasi = L.marker([this.tempat.lat, this.tempat.lon], { icon: centerIcon }).addTo(this.map);
    }

    this.routeMarkers = [];
    if (this.isRouteMode) {
      for (const r of this.ruteList) {
        const m = L.marker([r.lat, r.lon], { icon: cornerIcon })
          .bindTooltip(`Titik ${r.sequence}`, { direction: 'top' })
          .addTo(this.map);
        this.routeMarkers.push(m);
      }
    }
  }

  startTimer() {
    this.timerSubscription = interval(1500).subscribe(() => {
      this.getCoordinates();
      this.checkRuteTerdekat();
    });
  }

  checkRuteTerdekat() {
    if (this.activityStatus === 'belum') return;

    const toleransi = 0.0003;

    // Mode 1: Single Pin (Miqat, Salat Sunnah Tawaf, Tahallul)
    if (!this.isRouteMode) {
      if (!this.tempat?.lat || !this.tempat?.lon) return;
      const dekatLat = Math.abs(this.lat - this.tempat.lat) <= toleransi;
      const dekatLon = Math.abs(this.lon - this.tempat.lon) <= toleransi;
      if (dekatLat && dekatLon) {
        this.selesaiRute();
      }
      return;
    }

    // Mode 2: Route Loop 7 Putaran (Tawaf & Sa'i)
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

    if (this.urutanKunjungan.length === 0) {
      if (nomorRute === firstSeq) {
        this.urutanKunjungan.push(nomorRute);
        this.gambarJalur();
      }
      return;
    }

    const allSequences = this.ruteList.map(r => r.sequence);
    const visitedAllPoints = allSequences.every(seq => this.urutanKunjungan.includes(seq));

    if (nomorRute === firstSeq && visitedAllPoints) {
      this.putaran += 1;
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
        opacity: 0.85,
      }).addTo(this.map);
    }
  }

  getNextTarget(): number {
    if (this.ruteList.length === 0) return 1;

    const firstSeq = this.ruteList[0].sequence;
    if (this.urutanKunjungan.length === 0) {
      return firstSeq;
    }

    const unvisited = this.ruteList.find(r => !this.urutanKunjungan.includes(r.sequence));
    if (unvisited) {
      return unvisited.sequence;
    }

    return firstSeq;
  }

  moving() {
    if (this.markerUser) {
      this.markerUser.setLatLng([this.lat, this.lon]);
    }
  }

  // Simulasi untuk mode Single Pin
  simulasiTiba() {
    if (this.tempat?.lat && this.tempat?.lon) {
      this.isSimulating = true;
      this.lat = this.tempat.lat;
      this.lon = this.tempat.lon;
      this.moving();
      this.selesaiRute();
    }
  }

  // Simulasi untuk mode Route Loop 7 Putaran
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

  togglePanduan() {
    this.showPanduanCard = !this.showPanduanCard;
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
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
    }

    const userId = this.currentUser?.id;
    const actId = this.tempat?.id || this.activityId;

    if (userId && actId) {
      try {
        await firstValueFrom(
          this.tempatService.completeUserActivity(
            userId,
            actId,
            'selesai',
            this.lat,
            this.lon
          )
        );
      } catch (err) {
        console.error('Gagal mencatat riwayat umrah ke server:', err);
      }
    }

    const alert = await this.alertCtrl.create({
      header: 'Alhamdulillah!',
      subHeader: this.tempat.nama || this.tempat.name,
      message: 'Tahapan ibadah umrah ini telah tercatat selesai.',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Kembali ke Rangkaian',
          handler: () => {
            this.navCtrl.navigateBack(this.backHref);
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
