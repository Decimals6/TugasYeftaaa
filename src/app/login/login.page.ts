import { Component } from '@angular/core';
import { NavController, ToastController, LoadingController } from '@ionic/angular';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false
})
export class LoginPage {
  username_email = '';
  password = '';

  constructor(
    private authService: AuthService,
    private navCtrl: NavController,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.redirectByUser(user);
    }
  }

  private redirectByUser(user: any) {
    if (user.role === 'admin') {
      this.navCtrl.navigateRoot('/admin');
    } else if (
      user.role === 'leader' ||
      user.role === 'ketua_kloter' ||
      user.role === 'ketua_rombongan' ||
      user.role === 'ketua_regu'
    ) {
      this.navCtrl.navigateRoot('/leader');
    } else if (user.ibadah_type === 'umrah') {
      this.navCtrl.navigateRoot('/umroh');
    } else {
      this.navCtrl.navigateRoot('/home');
    }
  }

  async onSubmit() {
    if (!this.username_email || !this.password) {
      this.showToast('Username/Email dan Password harus diisi.', 'warning');
      return;
    }

    const loader = await this.loadingCtrl.create({
      message: 'Sedang masuk...',
      spinner: 'crescent'
    });
    await loader.present();

    this.authService.login({
      username_email: this.username_email,
      password: this.password
    }).subscribe({
      next: async (res) => {
        await loader.dismiss();
        this.showToast(`Selamat datang, ${res.data.name}`, 'success');

        // Navigasi rute sesuai role & jenis ibadah
        this.redirectByUser(res.data);
      },
      error: async (err) => {
        await loader.dismiss();
        const msg = err.error?.message || 'Gagal login. Periksa koneksi atau kredensial Anda.';
        this.showToast(msg, 'danger');
      }
    });
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2500,
      color,
      position: 'bottom'
    });
    await toast.present();
  }
}