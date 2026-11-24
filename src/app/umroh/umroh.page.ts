import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController, NavController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth.service';
import { TempatserviceService } from '../tempatservice.service';

@Component({
  selector: 'app-umroh',
  templateUrl: './umroh.page.html',
  styleUrls: ['./umroh.page.scss'],
  standalone: false,
})
export class UmrohPage implements OnInit {
  locations: any[] = [];
  isLoading: boolean = false;
  currentUser: any = null;

  constructor(
    private tempatService: TempatserviceService,
    private router: Router,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private authService: AuthService,
    private navCtrl: NavController
  ) { }

  ngOnInit() { }

  async ionViewWillEnter() {
    this.loadUserData();
    this.isLoading = true;
    try {
      this.locations = await this.tempatService.initData('umrah', true);
    } catch (error) {
      console.error('Error saat load data umrah:', error);
    } finally {
      this.isLoading = false;
    }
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

  bukaLokasi(loc: any) {
    if (!loc) return;
    const activities = Array.isArray(loc.list) ? loc.list : [];

    // Jika hanya ada 1 aktivitas (misal titik Miqat), langsung masuk ke detail aktivitas
    if (activities.length === 1) {
      this.router.navigate(['/umroh/activity', loc.id, activities[0].id]);
    } else {
      this.router.navigate(['/umroh/location', loc.id]);
    }
  }

  getJumlahAktivitasLabel(loc: any): string {
    const count = Array.isArray(loc?.list) ? loc.list.length : 0;
    return count === 1 ? '1 Tahapan' : `${count} Tahapan`;
  }

  async reset() {
    let countdown = 3;

    const alert = await this.alertCtrl.create({
      header: 'PERINGATAN KERAS',
      subHeader: 'Reset Seluruh Riwayat Umrah',
      message: `Tindakan ini akan menghapus semua progres ibadah umrah Anda dari server. Harap tunggu (${countdown} detik)...`,
      cssClass: 'custom-alert-danger',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Batal',
          role: 'cancel'
        },
        {
          text: `Reset Sekarang (${countdown}s)`,
          cssClass: 'btn-confirm-danger is-disabled',
          handler: () => {
            if (countdown > 0) {
              return false;
            }
            this.eksekusiResetServer();
            return true;
          }
        }
      ]
    });

    await alert.present();

    const intervalTimer = setInterval(() => {
      countdown--;
      const confirmBtn = document.querySelector('.custom-alert-danger .btn-confirm-danger') as HTMLButtonElement;
      const alertMsg = document.querySelector('.custom-alert-danger .alert-message');

      if (confirmBtn) {
        if (countdown > 0) {
          confirmBtn.innerHTML = `<span class="alert-button-inner">Reset Sekarang (${countdown}s)</span>`;
          if (alertMsg) {
            alertMsg.textContent = `Tindakan ini akan menghapus semua progres ibadah umrah Anda dari server. Harap tunggu (${countdown} detik)...`;
          }
        } else {
          confirmBtn.innerHTML = `<span class="alert-button-inner">YA, SAYA YAKIN RESET</span>`;
          confirmBtn.classList.remove('is-disabled');
          if (alertMsg) {
            alertMsg.textContent = 'Tombol reset telah terbuka. Klik tombol merah di bawah untuk mengosongkan riwayat.';
          }
          clearInterval(intervalTimer);
        }
      } else {
        clearInterval(intervalTimer);
      }
    }, 1000);
  }

  async eksekusiResetServer() {
    const userId = this.currentUser?.id;
    if (!userId) {
      console.warn('ID User tidak ditemukan');
      return;
    }

    const loader = await this.loadingCtrl.create({
      message: 'Mereset data dari server...',
      spinner: 'crescent'
    });
    await loader.present();

    try {
      await firstValueFrom(this.tempatService.resetUserActivities(userId));
      this.locations = await this.tempatService.initData('umrah', true);

      const successAlert = await this.alertCtrl.create({
        header: 'Berhasil',
        message: 'Seluruh progres ibadah umrah Anda telah dikosongkan.',
        buttons: ['OK']
      });
      await successAlert.present();
    } catch (err) {
      console.error('Gagal reset di database server:', err);
    } finally {
      await loader.dismiss();
    }
  }

  async logout() {
    const alert = await this.alertCtrl.create({
      header: 'Konfirmasi Keluar',
      message: 'Apakah Anda yakin ingin keluar dari akun?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Keluar',
          role: 'destructive',
          handler: () => {
            this.authService.logout();
            localStorage.removeItem('user_session');
            this.navCtrl.navigateRoot('/login');
          }
        }
      ]
    });
    await alert.present();
  }
}
